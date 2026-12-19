// Each tuple supplies the input contract, output contract and worked example.
export const specs={
 slug:['Python','A string of 0–1,000 letters, digits, hyphens and whitespace.','A lowercase string. Keep existing hyphens.','Splitting removes the outer spaces and produces My and API. Lowercasing and joining gives my-api.'],
 ids:['Python','0–10,000 signed integer IDs.','A list of integers. Preserve first occurrences without sorting.','Keep 3 and 1, skip the repeated 3, then append 2.'],
 totals:['Python','0–10,000 [route, bytes] pairs. Routes are case-sensitive strings and bytes are nonnegative integers.','A dictionary mapping each route to its total. Empty input gives {}.','Route a received 2 + 4 bytes. Route b received 1.'],
 window:['Python','[counts, k] with up to 10,000 nonnegative counts and integer k.','An integer. Return 0 unless 1 ≤ k ≤ len(counts).','The consecutive sums are 5, 7 and 5. The middle pair gives the maximum.'],
 join:['Python','[users, ids], each with 0–10,000 entries. Names are strings. Requested IDs may repeat.','A list of names or None in request order.','ID 2 maps to Raj, 3 is missing, and 1 maps to Ada.'],
 merge:['Python','0–10,000 closed intervals with integer endpoints, start ≤ end.','Disjoint [start, end] lists in ascending order. Adjacent integers alone do not overlap.','[1,3] touches [3,6]. Their union overlaps [5,8], so only [1,8] remains.'],
 errors:['Backend','A batch of 0–10,000 HTTP response codes between 100 and 599.','An integer count. Include repeated failures.','503 is a server failure. 200 is successful and 404 is a client error.'],
 page:['Backend','[count, size] with 0 ≤ count ≤ 10⁹ and 1 ≤ size ≤ 1,000.','An integer including the final partially filled page.','Two full pages hold 10 records. The remaining record requires a third page.'],
 retry:['Backend','[initial, cap, retries]. Delays are positive integer seconds. Retries range from 0 to 30.','A list of integer delays, excluding the original request.','The raw waits are 2, 4, 8 and 16. The cap replaces both longer waits with 5.'],
 lru:['Backend','[capacity, keys] with 0–1,000 cache slots and up to 10,000 requests.','An integer. Count every request as a miss at zero capacity.','1 and 2 miss. Reading 1 makes 2 oldest, so inserting 3 evicts 2. The final 1 still hits.'],
 limit:['Backend','[times, window, limit]. Up to 10,000 nondecreasing integer seconds, window ≥ 1 and limit ≥ 0.','A list of booleans, one per request, including rejected requests.','0 and 1 are accepted. At 2 the quota is full. At 5 the first request has expired, freeing one slot.'],
 deps:['Backend','Up to 500 directed edges. Repeated edges and self-dependencies are allowed.','A boolean. Every disconnected component must be free of cycles.','Service a needs b, but b also needs a. Neither can start first.']
};
export const schema='customers(id INTEGER PRIMARY KEY, name TEXT)\norders(id INTEGER PRIMARY KEY, customer_id INTEGER, amount INTEGER, status TEXT)';
export const datasets=[
 [[[1,'Ada'],[2,'Raj'],[3,'Mia']],[[10,1,40,'paid'],[11,2,90,'cancelled'],[12,1,60,'paid'],[13,2,60,'paid']]],
 [[[1,'Jo'],[2,'Jo']],[[5,2,50,'paid'],[2,1,50,'paid'],[3,1,0,'paid']]],
 [[[1,'Sam']],[]],
 [[],[]],
 [[[1,'Lee'],[2,'Kim']],[[6,1,100,'paid'],[4,1,20,'paid'],[9,2,10,'cancelled']]]
];
export const sql=[
 ['paid','Easy','Orders ready to ship','List paid orders worth at least 50 cents. Sort by amount descending, then by order ID ascending.','Combine two conditions with AND.','id, amount','Orders 12 and 13 tie at 60, so 12 comes first. The 90-cent order was cancelled.','SELECT id,amount FROM orders WHERE status=\'paid\' AND amount>=50 ORDER BY amount DESC,id'],
 ['count','Easy','Count paying customers','How many distinct customers have a paid order? Include zero-value paid orders.','Count distinct customer IDs after filtering.','One row with one integer, even for empty input.','Ada ordered twice but counts once. Raj also paid, giving two customers.','SELECT count(DISTINCT customer_id) FROM orders WHERE status=\'paid\''],
 ['revenue','Medium','Revenue by customer','List every customer and total paid cents, including customers without payments. Sort by customer ID.','Filter in the join condition so unmatched customers survive.','customer ID, name, total paid cents (zero if none)','Ada paid 40 + 60, Raj paid 60 and Mia has no payments.','SELECT c.id,c.name,coalesce(sum(o.amount),0) FROM customers c LEFT JOIN orders o ON c.id=o.customer_id AND o.status=\'paid\' GROUP BY c.id ORDER BY c.id'],
 ['inactive','Medium','Customers without payments','Find customers who have never paid, including those with only cancelled orders. Sort by ID.','Try a correlated NOT EXISTS.','customer ID, name','Mia has no orders. Raj has both a cancellation and a payment, so exclude him.','SELECT id,name FROM customers c WHERE NOT EXISTS (SELECT 1 FROM orders o WHERE o.customer_id=c.id AND o.status=\'paid\') ORDER BY id'],
 ['running','Hard','Running account balance','For each paid order compute cumulative paid cents for that customer in ascending order ID. Sort final rows by customer ID then order ID.','Use SUM over a partition and an ordered frame.','customer ID, order ID, running paid cents','Ada moves from 40 to 100. Raj starts his own balance at 60.','SELECT customer_id,id,sum(amount) OVER(PARTITION BY customer_id ORDER BY id) FROM orders WHERE status=\'paid\' ORDER BY customer_id,id'],
 ['leaders','Hard','Highest paying customers','Return all customers tied for the highest total paid cents. Only customers with a paid order qualify. Sort by customer ID.','Compute totals first, then compare each with the maximum total.','customer ID, total paid cents. No rows if nobody paid.','Ada leads with 100 cents versus Raj’s 60. Cancelled orders never increase totals.','WITH totals AS (SELECT customer_id,sum(amount) AS total FROM orders WHERE status=\'paid\' GROUP BY customer_id) SELECT * FROM totals WHERE total=(SELECT max(total) FROM totals) ORDER BY customer_id']
];
