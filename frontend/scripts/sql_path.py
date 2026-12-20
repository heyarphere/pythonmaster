"""Generate SQLite examples offline from reviewed public challenge data."""
import json
import sqlite3
from contextlib import closing
from pathlib import Path

source = Path(__file__).resolve().parents[1]/'content'


def solve(schema, fixture, query):
    with closing(sqlite3.connect(':memory:')) as db:
        for table, rows in zip(schema.splitlines(), fixture, strict=True):
            db.execute('CREATE TABLE '+table)
            if rows:
                params = ','.join('?' for _ in rows[0])
                db.executemany(f'INSERT INTO {table.split("(")[0]} VALUES ({params})', rows)
        db.execute('pragma query_only=on')
        return db.execute(query).fetchall()


def build(write):
    bank = json.loads((source/'sql-practice.json').read_text('utf8'))
    assert len({row['id'] for row in bank['tasks']}) == len(bank['tasks']) == 32
    for row in bank['tasks']:
        row['expected'] = [solve(bank['schema'],f,row['query']) for f in bank['fixtures']]
    write('resources/sql-reports.js','export default '+json.dumps(bank)+';\n')
