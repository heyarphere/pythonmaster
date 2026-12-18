// Each tuple contains a task, a hint and examples checked by Python.
export const challenges=[
 ['Return twice the integer n.','Multiply n by 2.',[[0,0],[4,8],[-2,-4]]],
 ['Return the HTTP status for a found book (True) or missing book (False).','Use 200 or 404.',[[true,200],[false,404]]],
 ['Normalize the route name to lowercase and add one leading slash.','Strip existing slashes before joining.',[['Users','/users'],['/BOOKS/','/books']]],
 ['Return the count of distinct IDs in a list.','Convert the list to a set.',[[[2,2,3],2],[[],0]]],
 ['Given [current time, expiry], return whether the time is strictly before expiry.','Compare n[0] with n[1].',[[[5,5],false],[[4,5],true],[[6,5],false]]],
 ['Return the first job in a queue, or None for an empty list.','Check the length before indexing.',[[[7,8],7],[[],null]]],
 ['Return Deploy if all build checks pass, otherwise Blocked.','Use all(n).',[[[true,true],'Deploy'],[[true,false],'Blocked']]],
 ['Distribute request number n across three servers numbered 0–2, starting at 0.','Use the remainder operator.',[[0,0],[4,1],[8,2]]]
];
