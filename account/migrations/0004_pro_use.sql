-- What each account has done with each Pro item: installed it with a token, or opened its source on
-- the site. One row per account, item and way, with a count.
create table pro_use (
  user_id text not null references "user" ("id") on delete cascade,
  item text not null,                   -- e.g. background-aurora
  via text not null,                    -- the token's id, or 'site' for the Source tab
  first_at text not null,
  last_at text not null,
  count integer not null,
  primary key (user_id, item, via)
);
create index pro_use_item_idx on pro_use (item);
