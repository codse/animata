-- Purchases by an account that already had Pro, each to be refunded. Written with the purchase
-- itself; notified_at is set once the email that asks for the refund has been sent.
create table paid_twice (
  transaction_id text primary key,
  created_at text not null,
  notified_at text
);
