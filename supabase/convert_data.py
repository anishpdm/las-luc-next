#!/usr/bin/env python3
"""
Convert the legacy MySQL dump (lmsdb.sql) into a Postgres-loadable data file
for Supabase: supabase/migrations/0003_data.sql

Strategy
--------
* The mysqldump uses positional INSERTs (`INSERT INTO `t` VALUES (...)`) — no
  column lists — and our Postgres schema in 0001_schema.sql preserves the exact
  original column order, so positional inserts line up 1:1.
* Identifiers: `t` -> lms."t" (schema-qualified, case-preserving quotes).
* String escaping: mysqldump emits MySQL backslash escapes (\\', \\\\, \\n …).
  We emit `SET standard_conforming_strings = off;` so Postgres interprets those
  the same way, avoiding any value-level rewriting.
* After loading, identity sequences are advanced past the imported max(id).

Usage:  python3 convert_data.py ../../LMS-Portal--BackEnd/lmsdb.sql
"""
import re
import sys
import os

SRC = sys.argv[1] if len(sys.argv) > 1 else "lmsdb.sql"
OUT = os.path.join(os.path.dirname(__file__), "migrations", "0003_data.sql")

# table -> primary key column (everything is `id` except purchase_settlement)
PK = {"purchase_settlement": "purchase_settlement_id"}

insert_re = re.compile(r"^INSERT INTO `([A-Za-z0-9_]+)` VALUES")
tables = []

with open(SRC, "r", encoding="utf-8", errors="replace") as f, open(OUT, "w", encoding="utf-8") as out:
    out.write("-- Auto-generated from lmsdb.sql by convert_data.py — do not edit by hand.\n")
    out.write("-- Run AFTER 0001_schema.sql (and optionally 0002_auth_rls.sql).\n")
    out.write("set search_path = lms, public;\n")
    out.write("set standard_conforming_strings = off;\n")
    out.write("set client_min_messages = warning;\n\n")

    for line in f:
        m = insert_re.match(line)
        if not m:
            continue
        table = m.group(1)
        if table not in tables:
            tables.append(table)
        # Replace only the leading `INSERT INTO `t` VALUES` portion.
        converted = insert_re.sub(f'INSERT INTO lms."{table}" VALUES', line, count=1)
        out.write(converted)

    out.write("\n-- Advance identity sequences past imported rows.\n")
    for t in tables:
        pk = PK.get(t, "id")
        out.write(
            f"select setval(pg_get_serial_sequence('lms.\"{t}\"', '{pk}'), "
            f"coalesce((select max(\"{pk}\") from lms.\"{t}\"), 1), true);\n"
        )

print(f"Wrote {OUT} for {len(tables)} tables: {', '.join(tables)}")
