
const express=require("express")
const app=express()
app.use(express.json())

const bcrypt=require("bcrypt")
const jwt=require("jsonwebtoken")
const SECRET_CODE="saikiran"
require("dotenv").config();

const db = require("./db.js")

app.get("/", (req, res) => {
  res.send("Server is running 🚀");
});


app.post("/register",(request,response)=>{
    const {name,password}=request.body

    const query=`SELECT * FROM user WHERE name = ?`
    db.get(query,[name],async (err,row)=>{
        if (row){
            return response.status(400).json({
                error : "user already exists"
            })
        }
        const hashedPassword = await bcrypt.hash(password , 10)
        console.log(hashedPassword)
        const sqlQuery=`INSERT INTO user (name,password) VALUES ( ?, ? )`
        db.run(sqlQuery,[name,hashedPassword],(err)=>{
            if(err){
                return response.status(400).json({
                    error : "error in registering user"
                })
            }
            response.status(200).json({
                message : "user inserted successfully"
            })
        })
    })
    
})

app.post("/login",(request,response)=>{
    const {name,password} = request.body

    const query=`SELECT * FROM user WHERE name = ? `
    db.get(query,[name], async (err,rows)=>{
        if (!rows){
            return response.status(400).json({
                error : "user not exists"
            })
        }

        const isMatch = await bcrypt.compare(password , rows.password)

        if (!isMatch) {
            return response.status(400).json({
                message : "password is in correct"
            })
        }
        const payload = {
            username : name
        }
        const token = jwt.sign(payload , SECRET_CODE)
        response.status(200).json({
            message : "login success",
            jwtToken : token
        })
    })
})

function authenticateToken(request,response,next){
    const authHeader = request.headers["authorization"]
    const token = authHeader && authHeader.split(" ")[1]

    if (!token) {
        response.status(400).json({
            error : "required Token"
        })
    }

    jwt.verify(token,SECRET_CODE,(err,user)=>{
        if (err){
            response.status(400).json({
                error : "token is invalid"
            })
        }
        next()
    })

}

app.get("/users",authenticateToken, (request,response)=>{
    const query = `SELECT * FROM user`
    db.all(query,[],(err,rows)=>{
        if (err) {
            return response.status(400).json({
                error : "query is wrong"
            })
        }
        response.status(200).json({
            data : rows
        })
    })

})

app.get("/books", authenticateToken, (req, res) => {
  console.log("Query:", req.query)

  let { limit, orderBy, order, offset } = req.query

  limit = limit ? parseInt(limit) : 5
  offset = offset ? parseInt(offset) : 0
  order = order && order.toUpperCase() === "DESC" ? "DESC" : "ASC"

  const allowedColumns = ["id", "name", "rating", "author"]
  orderBy = allowedColumns.includes(orderBy) ? orderBy : "id"

  const query = `
    SELECT * FROM books
    ORDER BY ${orderBy} ${order}
    LIMIT ? OFFSET ?
  `

  db.all(query, [limit, offset], (err, rows) => {
    if (err) {
      return res.status(500).json({ error: err.message })
    }

    res.json(rows)
  })
})

app.post("/books", authenticateToken, (req,res)=>{
    const {name,rating,author}=req.body

    if (!name || !rating || !author){
      return res.status(400).json({
        message:"all fields are required"
      })
    }
    const query=`INSERT INTO books (name,rating,author) VALUES (?,?,?)`
    db.run(query,[name,rating,author],(err)=>{
      if (err){
        console.log("db:error",err.message)
        return res.status(500).json({
          error:err.message
        })
      }
      res.status(200).json({
        message:"inserted successfully",
        bookId : this.lastId
      })
    })
})

// app.get("/books",(req,res)=>{
//   const dbObj=db.all("SELECT * FROM books",[],(err,rows)=>{
//     if (err){
//       console.log("message :",err.message)
//       return res.status(400).json({
//         error:err.message
//       })
//     }
//     res.json(rows)
//   })
// })
app.get("/books/:bookId", authenticateToken, (req,res)=>{
  const {bookId}=req.params
  console.log(bookId)
  db.get(`SELECT * FROM books WHERE id=${bookId}`,[],(err,row)=>{
    if (err){
      console.log("message",err.message)
      return res.status(400).json({
        error:err.message
      })
    }
    res.json(row)
  })
})

app.put("/books/:id", authenticateToken, (req,res)=>{
  const {id}=req.params
  const {name,rating,author}=req.body
  if (!name || !rating || !author){
    return res.status(300).json({
      message:"all fields are necessary"
    })
  }

  const query=`UPDATE books SET name = ?, rating = ?, author = ? WHERE id = ?`
  db.run(query,[name,rating,author,id],function (err){
    if (err){
      return res.status(400).json({
        error:err.message
      })
    }
    if (this.changes===0){
      return res.json({
        error:"id is not found"
      })
    }
    res.json({
      message:"updated successfully"
    })
  })
})

// app.put("/books/:id", (req, res) => {
//   const { id } = req.params
//   const { name, rating, author } = req.body

//   if (!name || !rating || !author) {
//     return res.status(400).json({
//       message: "All fields are required"
//     })
//   }

//   const sql = `
//     UPDATE books 
//     SET name = ?, rating = ?, author = ?
//     WHERE id = ?
//   `

//   db.run(sql, [name, rating, author, id], function (err) {
//     if (err) {
//       return res.status(500).json({
//         error: err.message
//       })
//     }

//     if (this.changes === 0) {
//       return res.status(404).json({
//         message: "book not found"
//       })
//     }

//     res.json({
//       message: "User updated successfully"
//     })
//   })
// })

app.delete("/books/:bookId", authenticateToken, (req,res)=>{
  const {bookId}=req.params
  if (!bookId){
    return res.status(400).json({
      error : "id is required"
    })
  }

  const query=`DELETE FROM books WHERE id = ?`
  db.run(query,[bookId],function(err){
    if (err){
      return res.status(400).json({
        message:err.message
      })
    }
    if (this.changes === 0){
      res.json({
        message : "id is not found"
      })
    }
    res.json({
      message : "delete successfully"
    })
  })

})

const PORT = process.env.PORT || 3000;

app.listen(PORT,()=>{
    console.log("server is running at 3000 port")
})