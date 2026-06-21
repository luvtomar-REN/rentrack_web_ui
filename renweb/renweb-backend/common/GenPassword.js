const bcrypt = require("bcrypt");

let pswrd = bcrypt.hashSync("lolomgwtg", 12);
console.log(pswrd);
