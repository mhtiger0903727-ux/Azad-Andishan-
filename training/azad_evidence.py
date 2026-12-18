"""Conservative owner-programmed analysis of explicitly structured integer claims.
No AI model, external calls, truth certification or arbitrary code execution.
"""
import re
import unicodedata
from azad_memory import TRANSLATE

DIGITS=str.maketrans("۰۱۲۳۴۵۶۷۸۹٠١٢٣٤٥٦٧٨٩","01234567890123456789")
MAX_CLAIMS=20
MAX_VALUE=1_000_000

def key_name(value):
    if not isinstance(value,str):raise ValueError("Invalid fact key")
    value=unicodedata.normalize("NFKC",value).translate(TRANSLATE).translate(DIGITS).casefold()
    value="".join(c for c in unicodedata.normalize("NFD",value) if not unicodedata.combining(c))
    value=" ".join(value.split())
    if not 1<=len(value)<=60 or not re.fullmatch(r"[\w -]+",value,re.UNICODE) or not any(c.isalnum() for c in value):
        raise ValueError("Invalid fact key")
    return value

def operation_keys(operation,keys):
    if operation not in ("verify","sum") or not isinstance(keys,list) or len(keys)!=(1 if operation=="verify" else 2):
        raise ValueError("Invalid analysis operation")
    keys=[key_name(k) for k in keys]
    if len(set(keys))!=len(keys):raise ValueError("Use distinct fact keys")
    return keys

def parse_line(line):
    """Only explicit reviewed lines: fact | key | integer (or Persian معادل)."""
    if not isinstance(line,str) or len(line)>200:return None
    parts=[p.strip() for p in line.split("|")]
    if len(parts)!=3 or parts[0].casefold() not in ("fact","واقعیت"):return None
    number=parts[2].translate(DIGITS).replace("−","-")
    if not re.fullmatch(r"-?\d{1,7}",number,re.ASCII):return None
    try:key=key_name(parts[1])
    except ValueError:return None
    value=int(number)
    return (key,value) if abs(value)<=MAX_VALUE else None

def analyze(operation,keys,claims):
    keys=operation_keys(operation,keys)
    if not isinstance(claims,list) or len(claims)>MAX_CLAIMS:raise ValueError("Too many structured claims")
    relevant=[]
    for i,c in enumerate(claims,1):
        if not isinstance(c,dict):raise ValueError("Invalid claim")
        key=key_name(c.get("key"));value=c.get("value");source=c.get("source")
        if type(value) is not int or abs(value)>MAX_VALUE or not isinstance(source,str) or not 1<=len(source)<=128:
            raise ValueError("Invalid claim")
        if key in keys:relevant.append((i,key,value,source))
    values={k:{v for _,name,v,_ in relevant if name==k} for k in keys}
    sources={src for _,_,_,src in relevant}
    refs=[i for i,*_ in relevant]
    # Contradiction wins over an otherwise plausible answer. Even conflicting
    # claims in a single document are not silently resolved.
    if any(len(v)>1 for v in values.values()):state="conflict";value=None
    elif any(not v for v in values.values()) or len(sources)<2:state="insufficient";value=None
    else:
        state="consistent" if operation=="verify" else "combined"
        value=sum(next(iter(values[k])) for k in keys)
    return {"state":state,"value":value,"refs":refs}

def compact(result):
    tag={"consistent":"A","combined":"A","conflict":"C","insufficient":"U"}[result["state"]]
    return tag+(str(result["value"]) if tag=="A" else "")+"|"+(",".join(map(str,result["refs"])) or "-")
