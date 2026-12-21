"""Offline authoring only. Execute our own fixed examples, never student input."""
import json, sqlite3, re
from pathlib import Path

# Each row has one teaching point. Only numbers and lists vary.
python = """Arithmetic|a + b * 3|Multiply before adding.
Arithmetic|a // b|Floor division rounds down to a whole number.
Arithmetic|a % b|Subtract the largest multiple of b that fits in a.
Arithmetic|-a // b|Round the negative quotient toward negative infinity.
Arithmetic|(a + b) ** 2|Add first and then square.
Arithmetic|abs(b * 3 - a)|Find the distance from zero.
Arithmetic|sum(divmod(a, b))|Add the floor quotient and the remainder.
Arithmetic|a & b|Keep only bit positions set in both integers.
Strings|len(str(a) * b)|Each repetition adds the digit count of a.
Strings|int(str(a)[::-1]) + b|Reverse the digits before converting back to an integer.
Strings|int(str(a) + str(b))|Concatenation joins the digits before conversion.
Strings|len(str(a).zfill(b))|Padding sets a minimum width without truncation.
Lists|v[-2] + v[0]|The second last element is at index -2.
Lists|sum(v[1::2])|Start at index 1 and skip every other element.
Lists|sum(v[::-2])|Start at the last element and step backwards by two.
Lists|sorted(v)[1]|Sort in ascending order and keep duplicates.
Lists|max(v) - min(v)|Subtract the smallest value from the largest.
Lists|sum(v[:b % 5])|The stop index is excluded.
Lists|v.index(max(v))|Return the zero-based position of the first maximum.
Lists|len(set(v))|Each distinct integer contributes once.
Loops|sum(range(b, a, 3))|Start at b and add three until just before a.
Loops|len(range(a, 0, -b))|Count descending steps strictly above zero.
Loops|sum(i*i for i in v if i % 2)|Only odd values pass the filter.
Loops|sum(x > b for x in v)|Each true comparison adds one.
Loops|sum(i*x for i,x in enumerate(v))|Multiply each value by its zero-based index.
Loops|sum(x*y for x,y in zip(v,v[1:]))|Add products of adjacent pairs.
Loops|sum(x % b for x in v)|Find each remainder before summing.
Loops|sum(x for x in v if x not in v[:2])|Exclude values matching either leading item.
Mappings|dict(enumerate(v))[b % 5]|Enumeration creates integer keys starting at zero.
Mappings|sum(dict.fromkeys(v))|Iterating a dictionary yields its unique keys.
Mappings|sum({x % b:x for x in v}.values())|The last value wins for each repeated remainder.
Mappings|len(set(v) & set(range(b)))|Count distinct values from zero through b minus one.
Functions|(lambda x, y=2: x*y)(a+b)|The omitted argument uses the default.
Functions|sum(map(abs,[a-b, b-a, b]))|Apply absolute value to each element first.
Functions|sum(filter(lambda x:x%3==0,v))|Only multiples of three survive.
Functions|next((x for x in v if x>b), -1)|Stop at the first match or return the default.
Logic|a if a % b else b|A zero remainder selects the else branch.
Logic|(a % b) or a|or returns the first truthy operand.
Logic|sum(0 < x < b for x in v)|Both bounds are strict.
Logic|int(all(x % b for x in v))|Any zero remainder makes all return false."""
backend = """Pagination|(a+b-1)//b|Ceiling division counts the final partial page.
Pagination|(b-1)*a|A one-based page b skips b minus one pages of size a.
Pagination|min(b,max(0,a-20))|After skipping 20 rows, return at most b.
Rate limits|max(0,a-3*b)|Three windows can accept at most three times the per-window limit when evenly filled.
Rate limits|min(a,2*b+5)|A bucket starts with 5 credits and refills twice up to capacity a.
Retries|sum(a*2**i for i in range(b))|Backoff starts at a milliseconds and doubles per wait.
Retries|a*(b+1)|Count one initial attempt plus b retries per request.
Caching|sum(k in {1,2,3} for k in v)|Count requests whose IDs are already in the fixed cache.
Caching|len(v)-len(set(v))|An empty unlimited cache misses once per distinct ID.
Workers|((a+b-1)//b)*3|Each batch of up to b parallel jobs takes three seconds.
Workers|max(0,a-b*4)|Four workers each finish b jobs before the queue is measured.
HTTP|sum(200 <= 100*(x%5+1) < 300 for x in v)|Only the 2xx class is successful.
HTTP|len(('id='+str(a)+'&page='+str(b)).encode())|All characters here use one UTF-8 byte.
HTTP|len(set(str(x).lower() for x in v))|Count unique header values after string normalization.
Latency|sorted(v)[len(v)//2]|With five observations the median is the third sorted value.
Latency|sum(x*10 > a for x in v)|Each measurement is in tens of milliseconds. Count strict deadline misses."""
sql = """Filtering|SELECT COUNT(*) FROM orders WHERE amount > B|Count rows strictly above the threshold.
Filtering|SELECT COALESCE(SUM(amount),0) FROM orders WHERE amount BETWEEN 0 AND B|BETWEEN includes both endpoints.
Aggregates|SELECT COUNT(DISTINCT amount) FROM orders|Repeated amounts count only once.
Aggregates|SELECT SUM(amount) FROM orders WHERE id % 2 = 1|Sum rows with odd identifiers.
Aggregates|SELECT MAX(amount) - MIN(amount) FROM orders|Subtract the two extremes.
Ordering|SELECT amount FROM orders ORDER BY amount DESC LIMIT 1 OFFSET 1|Skip one row in descending order.
Ordering|SELECT id FROM orders ORDER BY amount, id LIMIT 1|Break minimum amount ties by smaller ID.
Expressions|SELECT SUM(CASE WHEN amount >= B THEN 2 ELSE 1 END) FROM orders|Each qualifying row contributes two and every other row one.
NULLs|SELECT COUNT(NULLIF(amount,B)) FROM orders|NULLIF removes matching amounts from COUNT.
Subqueries|SELECT COUNT(*) FROM orders WHERE amount > (SELECT AVG(amount) FROM orders)|Compute the mean first and then count larger values.
Joins|SELECT COUNT(*) FROM orders x JOIN orders y ON x.amount < y.amount|Each smaller-to-larger pair contributes one row.
Windows|SELECT SUM(amount) OVER (ORDER BY id ROWS UNBOUNDED PRECEDING) FROM orders ORDER BY id LIMIT 1 OFFSET 2|The third running total includes IDs 1 through 3."""

def build():
    db=sqlite3.connect(':memory:')
    db.execute('CREATE TABLE orders(id INTEGER PRIMARY KEY, amount INTEGER)')
    total=0
    for name,rows in [('Python',python),('Backend',backend),('SQL',sql)]:
        data=[]
        for j,line in enumerate(rows.splitlines()):
            topic,expr,hint=line.split('|')
            cases=[]
            for i in range(100):
                a,b=11+i,2+(i*7+j)%9
                v=[i//10,i%10,(i*3+j)%13,(i*7+2)%11,(i*i+j)%9]
                if name=='SQL':
                    db.execute('DELETE FROM orders')
                    db.executemany('INSERT INTO orders VALUES (?,?)',enumerate(v,1))
                    code=expr
                    answer=db.execute(re.sub(r'\bB\b',str(b),code)).fetchone()[0]
                else:
                    code=expr
                    answer=eval(expr,dict(a=a,b=b,v=v))
                assert type(answer) is int
                cases.append([a,b,v,answer])
            inputs = {(a if re.search(r'\ba\b',code) else None,
                       b if re.search(r'\b[bB]\b',code) else None,
                       tuple(v) if name=='SQL' or 'v' in code else None) for a,b,v,_ in cases}
            assert len(inputs)==100, (name,expr)
            data.append([topic,code,hint,cases])
            total+=len(cases)
        Path('resources/'+name.lower()+'-drills.js').write_text('export default '+json.dumps(data,separators=(',',':'))+';\n',encoding='utf8',newline='\n')
    assert total==6800
    return total
if __name__=='__main__': build()
