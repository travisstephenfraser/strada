-- Strada — a star on a contact.
--
-- Additive and defaulted, so nothing in the request path breaks while it lands. This
-- is the opposite ordering hazard from a DROP: a dropped column takes the live API
-- down until PostgREST's schema cache is refreshed, so a drop deploys code first. An
-- ADD is invisible to the running code and unusable by the new code until the cache
-- reloads, so the order here is:
--
--   migrate -> neon data-api refresh-schema -> deploy code
--
-- No new policies. The four per-verb policies from 001 cover every column of this
-- table and FORCE ROW LEVEL SECURITY still applies, so a star is owned exactly as
-- strongly as a name is.
--
-- No CHECK constraint, and that is not an oversight. Every other limit in this schema
-- is stated twice — once in the Zod contract, once here — because the Data API is
-- reachable without going through apps/api. `boolean` needs no second statement:
-- Postgres already refuses everything that is not true, false or null, and NOT NULL
-- closes the third. The type IS the constraint.

-- ---------------------------------------------------------------------------
-- The column
-- ---------------------------------------------------------------------------
--
-- NOT NULL with a default rather than a nullable boolean, so a star is two-valued
-- rather than three-valued. `favorite is null` and `favorite = false` would otherwise
-- mean the same thing to a reader and different things to a filter, and every existing
-- row would arrive as null.
--
-- Postgres 11+ fills an added NOT NULL DEFAULT column from the catalog rather than
-- rewriting the heap, so this does not take an extended lock on a live table.

alter table contacts
  add column if not exists favorite boolean not null default false;

-- ---------------------------------------------------------------------------
-- Which layer it belongs to
-- ---------------------------------------------------------------------------
--
-- The operator layer, alongside `notes` and `priority`. Migration 003 split this table
-- into a wiki layer sync writes and an operator layer the app writes; a new column has
-- to join one of them, and this one is not a fact a wiki page could report. Nobody's
-- notes say whether you starred them.
--
-- That membership is enforced by construction rather than by a rule. `favorite` is
-- absent from WIKI_OWNED_FIELDS in packages/shared/src/sync.ts, so the merge planner
-- has no branch that could emit it, and absent from SEEDED_ON_CREATE, so a first run
-- cannot hand out a star either. The 003 trigger therefore needs no change: it guards
-- the wiki layer, and this column is not in it.
--
-- The trigger is left deliberately untouched for that reason. If a later change moves
-- `favorite` into the wiki layer, this comment is wrong and the trigger is the second
-- thing to fix; packages/shared/tests/sync.test.ts and
-- apps/api/tests/contacts.route.test.ts fail 10 assertions between them first.

comment on column contacts.favorite is
  'Operator layer (see migration 003). Written by the app only; wiki sync never sets it.';
