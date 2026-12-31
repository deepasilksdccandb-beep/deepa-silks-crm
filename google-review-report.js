/* Shared date and aggregation helpers for manually entered Google Reviews. */
var GoogleReviewReport=(function(){'use strict';
 function key(d){return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');}
 function formatted(s){return s.slice(8,10)+'/'+s.slice(5,7)+'/'+s.slice(0,4);}
 function filter(records,from,to){return (records||[]).filter(function(r){return (!from||r.date>=from)&&(!to||r.date<=to);}).slice().sort(function(a,b){return a.date.localeCompare(b.date);});}
 function monthly(rows){var by=Object.create(null);rows.forEach(function(r){var m=r.date.slice(0,7);if(!by[m])by[m]={month:m,total:0,negative:0,days:0};by[m].total+=r.total_reviews;by[m].negative+=r.negative_reviews;by[m].days++;});return Object.keys(by).sort().map(function(k){return by[k];});}
 function summary(rows){return rows.reduce(function(a,r){a.total+=r.total_reviews;a.negative+=r.negative_reviews;a.days++;return a;},{total:0,negative:0,days:0});}
 return {key:key,formatted:formatted,filter:filter,monthly:monthly,summary:summary};
})();
