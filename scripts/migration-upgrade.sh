#!/usr/bin/env bash
# Applies the Task 005 migration to a database that already holds a giveaway and an
# entry, as production does. Needs a running local Supabase; leaves it freshly reset.
set -euo pipefail
cd "$(dirname "$0")/.."
eval "$(supabase status -o env)"
sql() { psql "$DB_URL" -v ON_ERROR_STOP=1 -qtAc "$1"; }
expect() { local got; got=$(sql "$1"); [ "$got" = "$2" ] || { echo "FAIL $3: got '$got'"; exit 1; }; echo "ok - $3"; }

supabase db reset --version 20261226120000
U1=11111111-1111-1111-1111-111111111111
U2=22222222-2222-2222-2222-222222222222
U3=33333333-3333-3333-3333-333333333333
sql "insert into auth.users (id, email) values ('$U1','a@example.com'), ('$U2','b@example.com'), ('$U3','c@example.com')"
ORG=$(sql "insert into public.organizers (user_id, display_name) values ('$U1','Old organizer') returning id")
new_giveaway() { sql "insert into public.giveaways (organizer_id, title, prize_description, prize_type, entry_start, entry_end, status) values ('$ORG','$1','A prize','other', now() - interval '2 days', now() + interval '$2', 'open') returning id"; }
enter() { sql "insert into public.entries (giveaway_id, user_id, social_platform, social_user_id) values ('$1','$2','x','$2')"; }
OPEN=$(new_giveaway "Old open" "3 days")
CLOSED=$(new_giveaway "Old closed" "-1 day")
enter "$OPEN" $U2
enter "$CLOSED" $U2

supabase migration up

expect "select count(*) from public.giveaways" 2 "no giveaway is lost"
expect "select count(*) from public.entries" 2 "no entry is lost"
expect "select count(*) from public.giveaways where legacy_unfunded and status = 'open'" 2 "old giveaways are marked legacy and unchanged"
enter "$OPEN" $U3
expect "select count(*) from public.entries where giveaway_id = '$OPEN'" 2 "an old giveaway still accepts entries"
NEW=$(new_giveaway "New unfunded" "3 days")
if enter "$NEW" $U2 2>/dev/null; then echo "FAIL an unfunded new giveaway accepted an entry"; exit 1; fi
echo "ok - a new giveaway accepts no entry before its lock"

# Rollback: the old app must work again, with nothing lost. Run twice on purpose.
run() { psql "$DB_URL" -v ON_ERROR_STOP=1 -qf "$1"; }
run scripts/rollback/20261226180000_down.sql
run scripts/rollback/20261226180000_down.sql
enter "$NEW" $U2
expect "select count(*) from public.giveaways" 3 "rollback keeps every giveaway"
expect "select count(*) from public.entries" 4 "rollback keeps every entry and accepts new ones"

# Releasing again after a rollback.
run scripts/rollback/20261226180000_reapply.sql
enter "$NEW" $U3
expect "select count(*) from public.entries where giveaway_id = '$NEW'" 2 "a giveaway published during rollback keeps working"
LATER=$(new_giveaway "Published after re-release" "3 days")
if enter "$LATER" $U2 2>/dev/null; then echo "FAIL the funding rule did not come back"; exit 1; fi
echo "ok - the funding rule is back after re-applying"

supabase db reset
