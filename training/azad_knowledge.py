"""Owner-reviewed lexical knowledge index. No web fetch, neural model or network."""
from collections import Counter, defaultdict
from contextlib import contextmanager
import hashlib
import math
import os
from pathlib import Path
import re
import sqlite3
import time
import unicodedata
import uuid
from urllib.parse import urlsplit
from azad_memory import validate_owner, checked_text, RECORD, STOP, TRANSLATE
from azad_evidence import analyze, operation_keys, parse_line, MAX_CLAIMS

MAX_DOCUMENTS=200
MAX_BODY=8000
MAX_QUERY=1000
PAGE_SIZE=15
MAX_RESULTS=6
CHUNK=700
OVERLAP=90
EXTRA_STOP=set("what which how who when does did was were have has about find search tell please definition many چیست کیست کجاست کدام چگونه چطور چند چرا لطفا بگو توضیح بده اطلاعات مورد می شود شده بود هستند باشد".split())
DIGITS=str.maketrans("۰۱۲۳۴۵۶۷۸۹٠١٢٣٤٥٦٧٨٩","01234567890123456789")

def tokens(text):
    text=unicodedata.normalize("NFKC",text).translate(TRANSLATE).translate(DIGITS).casefold()
    text="".join(c for c in unicodedata.normalize("NFD",text) if not unicodedata.combining(c))
    return [t for t in re.findall(r"[^\W_]+",text) if 1<len(t)<=64 and t not in STOP and t not in EXTRA_STOP]

def source_url(value):
    value=checked_text(value,2000)
    if any(c.isspace() or ord(c)<32 or ord(c)==127 or c=="\\" for c in value):
        raise ValueError("Invalid source URL")
    try:
        p=urlsplit(value);port=p.port
        if p.scheme!="https" or not p.hostname or p.username is not None or p.password is not None:
            raise ValueError("Invalid source URL")
    except (ValueError,UnicodeError):raise ValueError("Invalid source URL") from None
    return value

def spans(body):
    """Bounded overlapping, original Unicode character offsets (not byte offsets)."""
    start=0
    while start<len(body):
        end=min(start+CHUNK,len(body))
        if end<len(body):
            cut=max(body.rfind("\n",start+CHUNK//2,end),body.rfind(" ",start+CHUNK//2,end))
            if cut>start:end=cut+1
        if body[start:end].strip():yield start,end
        if end==len(body):break
        nex=max(start+1,end-OVERLAP)
        # Keep overlap but avoid starting in the middle of a word where practical.
        boundary=body.find(" ",nex,min(nex+30,end))
        start=boundary+1 if boundary>=0 else nex

class KnowledgeStore:
    def __init__(self,path):
        self.path=Path(path)
        self.path.parent.mkdir(parents=True,mode=0o700,exist_ok=True)
        fd=os.open(self.path,os.O_CREAT|os.O_RDWR|getattr(os,"O_NOFOLLOW",0),0o600)
        os.close(fd);self.path.chmod(0o600)
        with self.db() as db:
            db.executescript("""
              CREATE TABLE IF NOT EXISTS documents(
                owner TEXT NOT NULL,id TEXT NOT NULL,title TEXT NOT NULL,url TEXT NOT NULL,
                rights TEXT NOT NULL,body TEXT NOT NULL,sha256 TEXT NOT NULL,created INTEGER NOT NULL,
                PRIMARY KEY(owner,id),UNIQUE(owner,sha256),UNIQUE(owner,url));
              CREATE TABLE IF NOT EXISTS passages(
                owner TEXT NOT NULL,doc TEXT NOT NULL,ordinal INTEGER NOT NULL,
                start INTEGER NOT NULL,end INTEGER NOT NULL,length INTEGER NOT NULL,
                PRIMARY KEY(owner,doc,ordinal),
                FOREIGN KEY(owner,doc) REFERENCES documents(owner,id) ON DELETE CASCADE);
              CREATE TABLE IF NOT EXISTS postings(
                owner TEXT NOT NULL,doc TEXT NOT NULL,ordinal INTEGER NOT NULL,term TEXT NOT NULL,tf INTEGER NOT NULL,
                PRIMARY KEY(owner,term,doc,ordinal),
                FOREIGN KEY(owner,doc,ordinal) REFERENCES passages(owner,doc,ordinal) ON DELETE CASCADE);
              CREATE INDEX IF NOT EXISTS knowledge_posting_doc ON postings(owner,doc,ordinal);
              CREATE INDEX IF NOT EXISTS knowledge_recent ON documents(owner,created DESC,id);
            """)
    @contextmanager
    def db(self):
        db=sqlite3.connect(self.path,timeout=10)
        try:
            db.execute("PRAGMA foreign_keys=ON")
            db.execute("PRAGMA secure_delete=ON")
            yield db;db.commit()
        except BaseException:db.rollback();raise
        finally:db.close()

    def add(self,owner,title,url,rights,body,confirmed):
        owner=validate_owner(owner)
        if confirmed is not True:raise ValueError("Source review required")
        title=checked_text(title,200);url=source_url(url)
        rights=checked_text(rights,400);body=checked_text(body,MAX_BODY)
        digest=hashlib.sha256(body.encode()).hexdigest()
        segments=[(start,end,Counter(tokens(body[start:end]))) for start,end in spans(body)]
        segments=[(start,end,freq) for start,end,freq in segments if freq]
        if not segments:raise ValueError("Source must contain indexable terms")
        rid=uuid.uuid4().hex
        with self.db() as db:
            db.execute("BEGIN IMMEDIATE")
            if db.execute("SELECT COUNT(*) FROM documents WHERE owner=?",(owner,)).fetchone()[0]>=MAX_DOCUMENTS:
                raise ValueError("Knowledge library full; delete a source first")
            try:
                db.execute("INSERT INTO documents VALUES (?,?,?,?,?,?,?,?)",(owner,rid,title,url,rights,body,digest,time.time_ns()//1000))
            except sqlite3.IntegrityError:raise ValueError("Duplicate source URL or content") from None
            for i,(start,end,freq) in enumerate(segments):
                db.execute("INSERT INTO passages VALUES (?,?,?,?,?,?)",(owner,rid,i,start,end,sum(freq.values())))
                db.executemany("INSERT INTO postings VALUES (?,?,?,?,?)",[(owner,rid,i,t,c) for t,c in freq.items()])
        return {"id":rid,"sha256":digest,"passages":len(segments)}

    def list(self,owner,offset=0):
        owner=validate_owner(owner)
        if type(offset) is not int or not 0<=offset<MAX_DOCUMENTS:raise ValueError("Invalid offset")
        with self.db() as db:
            rows=db.execute("""SELECT id,title,url,rights,sha256,created,length(body)
                FROM documents WHERE owner=? ORDER BY created DESC,id DESC LIMIT ? OFFSET ?""",
                (owner,PAGE_SIZE+1,offset)).fetchall()
        fields=("id","title","url","rights","sha256","created","characters")
        return {"records":[dict(zip(fields,row)) for row in rows[:PAGE_SIZE]],"next_offset":offset+PAGE_SIZE if len(rows)>PAGE_SIZE else None}

    def get(self,owner,rid):
        owner=validate_owner(owner)
        if not isinstance(rid,str) or not RECORD.fullmatch(rid):raise ValueError("Invalid source ID")
        with self.db() as db:
            row=db.execute("SELECT id,title,url,rights,sha256,created,body FROM documents WHERE owner=? AND id=?",(owner,rid)).fetchone()
        return dict(zip(("id","title","url","rights","sha256","created","body"),row)) if row else None

    def delete(self,owner,rid):
        owner=validate_owner(owner)
        if not isinstance(rid,str) or not RECORD.fullmatch(rid):raise ValueError("Invalid source ID")
        with self.db() as db:
            db.execute("BEGIN IMMEDIATE")
            return db.execute("DELETE FROM documents WHERE owner=? AND id=?",(owner,rid)).rowcount

    def analyze(self,owner,operation,keys):
        """Scan *all* owner-reviewed explicit facts, never just top-ranked hits.
        A cap overflow abstains rather than hiding contradictory claims.
        """
        owner=validate_owner(owner);keys=operation_keys(operation,keys)
        matches=[];claims=[]
        with self.db() as db:
            db.execute("BEGIN")
            sources=db.execute("SELECT id,title,url,rights,body,sha256 FROM documents WHERE owner=? ORDER BY sha256",(owner,))
            for doc,title,url,rights,body,digest in sources:
                start=0
                for raw in body.splitlines(keepends=True):
                    excerpt=raw.rstrip("\r\n")
                    fact=parse_line(excerpt)
                    if fact and fact[0] in keys:
                        if len(matches)==MAX_CLAIMS:
                            return {"state":"too_many","value":None,"refs":[],"matches":[],"source_count":0,"operation":operation,"keys":keys}
                        key,value=fact
                        claims.append({"key":key,"value":value,"source":doc})
                        matches.append({"source_id":doc,"title":title,"url":url,"rights":rights,"sha256":digest,
                                        "start":start,"end":start+len(excerpt),"excerpt":excerpt,"key":key,"value":value})
                    start+=len(raw)
        result=analyze(operation,keys,claims)
        return {**result,"matches":matches,"source_count":len({m["source_id"] for m in matches}),"operation":operation,"keys":keys}

    def search(self,owner,query):
        owner=validate_owner(owner);query=checked_text(query,MAX_QUERY)
        words=sorted(set(tokens(query)))
        if len(words)>32:raise ValueError("Use a shorter, specific query")
        if not words:return {"status":"no_match","matches":[],"source_count":0}
        ph=",".join("?" for _ in words)
        with self.db() as db:
            db.execute("BEGIN")
            n,avg=db.execute("SELECT COUNT(*),AVG(length) FROM passages WHERE owner=?",(owner,)).fetchone()
            if not n:return {"status":"no_match","matches":[],"source_count":0}
            rows=db.execute(f"""SELECT p.doc,p.ordinal,p.term,p.tf,c.length,c.start,c.end,d.sha256
                FROM postings p JOIN passages c ON c.owner=p.owner AND c.doc=p.doc AND c.ordinal=p.ordinal
                JOIN documents d ON d.owner=p.owner AND d.id=p.doc
                WHERE p.owner=? AND p.term IN ({ph}) ORDER BY p.doc,p.ordinal,p.term""",(owner,*words)).fetchall()
            df=Counter(r[2] for r in rows);candidates={}
            for doc,ordinal,term,tf,length,start,end,digest in rows:
                key=(doc,ordinal)
                item=candidates.setdefault(key,{"score":0.0,"terms":[],"start":start,"end":end,"digest":digest})
                idf=math.log(1+(n-df[term]+.5)/(df[term]+.5))
                item["score"]+=idf*(tf*2.2)/(tf+1.2*(.25+.75*length/avg))
                item["terms"].append(term)
            # Favor coverage, then lexical BM25. Do not invent a confidence probability.
            ranked=sorted(candidates.items(),key=lambda x:(-len(x[1]["terms"]),-x[1]["score"],x[1]["digest"],x[0][1]))
            matches=[];used=Counter();seen_spans=defaultdict(list)
            for (doc,ordinal),item in ranked:
                if used[doc]>=2:continue
                if any(min(item["end"],b)-max(item["start"],a)>OVERLAP//2 for a,b in seen_spans[doc]):continue
                title,url,rights,body,digest=db.execute(
                    "SELECT title,url,rights,body,sha256 FROM documents WHERE owner=? AND id=?",(owner,doc)).fetchone()
                start,end=item["start"],item["end"]
                matches.append({"source_id":doc,"title":title,"url":url,"rights":rights,"sha256":digest,
                                "start":start,"end":end,"excerpt":body[start:end],"matched_terms":sorted(item["terms"])})
                used[doc]+=1;seen_spans[doc].append((start,end))
                if len(matches)==MAX_RESULTS:break
        return {"status":"matches" if matches else "no_match","matches":matches,"source_count":len(used)}
