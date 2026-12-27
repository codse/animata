-- Purchases by an account that already had Pro, each to be refunded. Written with the purchase
-- itself. claimed_at is set while a run sends the email that asks for the refund, and notified_at
-- once it has been sent.
create table paid_twice (
  transaction_id text primary key,
  user_id text not null,
  source text not null,
  created_at text not null,
  claimed_at text,
  notified_at text
);
