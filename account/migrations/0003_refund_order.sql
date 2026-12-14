-- Full refunds, kept so one that arrives before the purchase it refunds still applies when the
-- purchase (or its subscription) lands.
create table refund (
  transaction_id text primary key,
  subscription_id text,
  event_at text not null
);

create index refund_subscription_idx on refund (subscription_id);
create index licence_transaction_idx on licence (transaction_id);
