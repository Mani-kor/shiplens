import test from 'node:test';
import assert from 'node:assert/strict';
import {parseCSV, clean, summarize, watchlist} from './analytics.mjs';
const head='order_id,city,order_status,expected_delivery_date,actual_delivery_date,delivery_type,order_date';
const records=[
  '1,"Vizag, AP",Delivered,2025-01-02,2025-01-03,Express,2025-01-01',
  '1,"Vizag, AP",Delivered,2025-01-02,2025-01-03,Express,2025-01-01',
  '2,Pune,Delivered,2025-01-02,2025-01-02,Standard,2025-01-01',
  '3,Pune,Cancelled,2025-01-02,,Standard,2025-01-01',
  '4,Pune,Delivered,2025-01-02,,Express,2025-01-01',
  '5,Pune,Delivered,2025-01-02,2025-01-01,Express,2025-01-01',
  '5,Pune,Delivered,2025-01-02,2025-01-04,Express,2025-01-01',
  ',Pune,Delivered,2025-01-02,2025-01-02,Express,2025-01-01'
];
const {orders,quality}=clean(parseCSV([head,...records].join('\r\n')));
test('duplicate, conflict and missing-data rules',()=>assert.deepEqual(quality,{duplicate:1,conflict:1,missingId:1,invalidDates:1}));
test('denominator excludes cancelled and missing, exact deadline is on time',()=>{
  assert.deepEqual(summarize(orders),{count:4,valid:2,late:1,cancelled:1,cities:[{city:'Vizag, AP',valid:1,late:1},{city:'Pune',valid:1,late:0}]});
});
test('watchlist enforces threshold and minimum sample size',()=>{
  assert.equal(watchlist(orders,.2,2).length,0);
  assert.deepEqual(watchlist(orders,.2,1),[{city:'Vizag, AP',mode:'Express',deliveries:1,late:1,rate:1}]);
});
test('invalid file produces a useful error',()=>assert.throws(()=>parseCSV('name,color\nA,RED'),/Missing columns/));
test('quoted fields preserve escaped quotes and newlines',()=>{
  const input=head+'\n1,"A ""quoted""\ncity",Delivered,2025-01-02,2025-01-02,Standard,2025-01-01';
  assert.equal(parseCSV(input)[0].city,'A "quoted"\ncity');
});
