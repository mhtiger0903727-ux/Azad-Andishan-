"""Owner-programmed, bounded, offline exact arithmetic and comparison.

This is deterministic software, not a neural model or an external AI service.
Only a narrowly defined arithmetic grammar is accepted; no eval/exec.
"""
from fractions import Fraction
import re

ENGINE = "azad-local-reasoning-v1"
PROVENANCE = {"architecture":ENGINE,"initialization":"deterministic","origin":"owner-programmed"}
TRANSLATION=str.maketrans("۰۱۲۳۴۵۶۷۸۹٠١٢٣٤٥٦٧٨٩×÷−٫", "01234567890123456789*/-.")
TOKEN=re.compile(r"\d+(?:\.\d+)?|[()+*/-]")
ALLOWED=re.compile(r"[0-9.()+*/\-\s]+")
MAX_TEXT=160
MAX_TOKENS=64
MAX_BITS=160


class CalculationError(ValueError):
    pass


def normalize(text):
    return text.translate(TRANSLATION).strip()


def bounded(value):
    if max(value.numerator.bit_length(),value.denominator.bit_length())>MAX_BITS:
        raise CalculationError("result too large")
    return value


class Parser:
    def __init__(self,text):
        if not isinstance(text,str) or not text or len(text)>MAX_TEXT or not ALLOWED.fullmatch(text):
            raise CalculationError("unsupported expression")
        self.tokens=TOKEN.findall(text)
        if "".join(self.tokens)!=re.sub(r"\s+","",text) or not 1<=len(self.tokens)<=MAX_TOKENS:
            raise CalculationError("invalid or overly complex expression")
        self.pos=0

    def peek(self):
        return self.tokens[self.pos] if self.pos<len(self.tokens) else None

    def take(self):
        value=self.peek()
        if value is None: raise CalculationError("unexpected end")
        self.pos+=1
        return value

    def factor(self,depth):
        if depth>16: raise CalculationError("too deeply nested")
        token=self.take()
        if token in ("+","-"):
            value=self.factor(depth+1)
            return bounded(value if token=="+" else -value)
        if token=="(":
            v=self.expr(depth+1)
            if self.take()!=")": raise CalculationError("unclosed parenthesis")
            return v
        if not re.fullmatch(r"[0-9]{1,10}(?:\.[0-9]{1,10})?",token):
            raise CalculationError("invalid number")
        return bounded(Fraction(token))

    def term(self,depth):
        v=self.factor(depth)
        while self.peek() in ("*","/"):
            op=self.take(); w=self.factor(depth)
            if op=="/" and not w: raise CalculationError("division by zero")
            v=bounded(v*w if op=="*" else v/w)
        return v

    def expr(self,depth):
        v=self.term(depth)
        while self.peek() in ("+","-"):
            op=self.take(); w=self.term(depth)
            v=bounded(v+w if op=="+" else v-w)
        return v

    def parse(self):
        v=self.expr(0)
        if self.peek() is not None: raise CalculationError("unexpected token")
        return v


def calculate(expression):
    return Parser(normalize(expression)).parse()


def number_text(value):
    return str(value.numerator) if value.denominator==1 else f"{value.numerator}/{value.denominator}"


def solve_prompt(prompt):
    """Return exact answer for supported explicit prompts, or None for other topics."""
    if not isinstance(prompt,str) or len(prompt)>MAX_TEXT+32:
        return None
    original=prompt.strip()
    text=normalize(original).rstrip("?؟=").strip()
    if not text:
        return None
    fa=bool(re.search(r"[\u0600-\u06ff]",original))
    try:
        # Comparison requests must explicitly identify the two expressions.
        cmp=re.fullmatch(r"(?:مقایسه\s*[:：]?\s*(.+?)\s+و\s+(.+)|Compare\s*[:：]?\s*(.+?)\s+and\s+(.+))",text,re.I)
        if cmp:
            a,b=(cmp.group(1),cmp.group(2)) if cmp.group(1) is not None else (cmp.group(3),cmp.group(4))
            if not ALLOWED.fullmatch(a) or not ALLOWED.fullmatch(b): return None
            x,y=calculate(a),calculate(b)
            return {"text":">" if x>y else "<" if x<y else "=","provenance":dict(PROVENANCE)}
        parity=re.fullmatch(r"([+-]?\d{1,10})\s+(?:زوج یا فرد|even or odd)",text,re.I)
        if parity:
            even=int(parity.group(1))%2==0
            return {"text":("زوج" if even else "فرد") if fa else ("even" if even else "odd"),"provenance":dict(PROVENANCE)}
        expr=re.sub(r"^(?:(?:محاسبه|حاصل|نتیجه)\s*[:：]?\s*|(?:calculate|compute|sum)\s*[:：]?\s*)","",text,count=1,flags=re.I)
        if not ALLOWED.fullmatch(expr) or not re.search(r"\d",expr) or not re.search(r"[+*/-]",expr):
            return None
        return {"text":number_text(calculate(expr)),"provenance":dict(PROVENANCE)}
    except CalculationError as exc:
        msg=("تقسیم بر صفر تعریف نشده است." if str(exc)=="division by zero" else "عبارت محاسباتی نامعتبر یا بیش از حد پیچیده است.") if fa else ("Division by zero is undefined." if str(exc)=="division by zero" else "Invalid or overly complex arithmetic expression.")
        return {"text":msg,"provenance":dict(PROVENANCE),"calculation_error":True}
