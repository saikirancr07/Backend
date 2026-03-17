const sqlite3=require("sqlite3").verbose()

//this will create database.db file
const db=new sqlite3.Database('./database.db',(err)=>{
    if (err){
        console.log("error in database",err.message)
    }
    else{
        console.log("database connected")
    }
})

db.serialize(()=>{
    db.run(`
        CREATE TABLE IF NOT EXISTS user(
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        password TEXT NOT NULL
        )
        
        `)
})

db.serialize(()=>{
    db.run(
        `CREATE TABLE IF NOT EXISTS books (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        rating INTEGER,
        author TEXT NOT NULL)`
    )
})

module.exports=db