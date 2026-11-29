# Chapter 6. Where conversations and approvals are kept.
#
# No DATABASE_URL: they're kept in the server's memory, and lost when it stops.
# With DATABASE_URL: they're kept in Postgres (Supabase, or the Postgres container in compose.yaml).
# Make the tables first with sql/schema.sql.

import json
import os
import uuid

DATABASE_URL = os.environ.get("DATABASE_URL")


class MemoryStore:
    kind = "memory"

    def __init__(self):
        self.conversations = {}  # id -> {"user": ..., "messages": [...]}
        self.approvals = {}

    def new_conversation(self, user):
        cid = str(uuid.uuid4())
        self.conversations[cid] = {"user": user, "messages": []}
        return cid

    def history(self, cid, user):
        c = self.conversations.get(cid)
        if not c or c["user"] != user:  # someone else's conversation looks the same as no conversation
            return None
        return list(c["messages"])

    def add(self, cid, role, content):
        self.conversations[cid]["messages"].append({"role": role, "content": content})

    def add_approval(self, cid, user, tool, tool_input):
        aid = str(uuid.uuid4())
        self.approvals[aid] = {"id": aid, "conversation_id": cid, "user": user, "tool": tool,
                               "input": tool_input, "status": "waiting", "result": None}
        return aid

    def get_approval(self, aid, user):
        a = self.approvals.get(aid)
        return a if a and a["user"] == user else None

    def set_approval(self, aid, status, result):
        self.approvals[aid].update(status=status, result=result)

    def ping(self):
        return True


class PostgresStore:
    kind = "postgres"

    def connect(self):
        import psycopg
        # prepare_threshold=None: Supabase's transaction pooler (port 6543) can't keep prepared statements.
        return psycopg.connect(DATABASE_URL, autocommit=True, prepare_threshold=None, connect_timeout=5)

    def one(self, sql, args=()):
        with self.connect() as conn:
            return conn.execute(sql, args).fetchone()

    def new_conversation(self, user):
        return str(self.one("insert into conversations (user_id) values (%s) returning id", (user,))[0])

    def history(self, cid, user):
        with self.connect() as conn:
            # The user_id check means Maya can't read Sam's conversation, even if she guesses its id.
            if not conn.execute("select 1 from conversations where id = %s and user_id = %s", (cid, user)).fetchone():
                return None
            rows = conn.execute("select role, content from messages where conversation_id = %s order by id", (cid,)).fetchall()
            return [{"role": r, "content": c} for r, c in rows]

    def add(self, cid, role, content):
        self.one("insert into messages (conversation_id, role, content) values (%s, %s, %s) returning id", (cid, role, content))

    def add_approval(self, cid, user, tool, tool_input):
        return str(self.one("insert into approvals (conversation_id, user_id, tool, input) values (%s, %s, %s, %s) returning id",
                            (cid, user, tool, json.dumps(tool_input)))[0])

    def get_approval(self, aid, user):
        row = self.one("select id, conversation_id, tool, input, status, result from approvals where id = %s and user_id = %s", (aid, user))
        if not row:
            return None
        return {"id": str(row[0]), "conversation_id": str(row[1]), "user": user, "tool": row[2],
                "input": row[3], "status": row[4], "result": row[5]}

    def set_approval(self, aid, status, result):
        self.one("update approvals set status = %s, result = %s where id = %s returning id", (status, json.dumps(result), aid))

    def ping(self):
        self.one("select 1")
        return True


def is_uuid(text):
    try:
        uuid.UUID(text)
        return True
    except (ValueError, TypeError):
        return False


store = PostgresStore() if DATABASE_URL else MemoryStore()
