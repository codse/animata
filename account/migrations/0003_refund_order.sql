-- Refunds that arrive before the purchase they refund, applied when the purchase lands.
create table pending_refund (
  transaction_id text primary key,
  event_at text not null
);

create index licence_transaction_idx on licence (transaction_id);
