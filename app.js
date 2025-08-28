const express = require('express');
const app = express();
const path = require('path');
const mongoose = require("mongoose");
const port = 8080;
const methodOverride = require('method-override');
const Listing = require('./models/listing');
const session = require('express-session');
const  flash = require('connect-flash');
const passport = require('passport');
const LocalStrategy = require('passport-local');
const User = require('./models/user');
const engine = require('ejs-mate');

let MONGOURL = 'mongodb://127.0.0.1:27017/test011';
main()
.then(() => {
console.log("connection successful");
})
.catch((err) => console.log(err));

async function main() {
  await mongoose.connect(MONGOURL);
}

// Set EJS as the view engine
app.set('view engine', 'ejs');
app.use(express.urlencoded({ extended: true }));

// Set the views directory explicitly
app.set('views', path.join(__dirname, 'views'));

// Serve static files
app.use(express.static(path.join(__dirname, 'public')));

app.use(methodOverride('_method'));
app.engine('ejs', engine);

const sessionOptions = {
    secret: "mysupersecretcode",
    resave: false,
    saveUninitialized: true,
    cookie: {
        expires: Date.now() + 7 * 24 * 60 * 60 * 1000,
        maxAge: 7 * 24 * 60 * 60 * 1000,
        httpOnly: true,
    },
};

app.use(session(sessionOptions));
app.use(flash());

app.use((req, res, next) =>{
  res.locals.success = req.flash("success");
  res.locals.currUser = req.user;
  next(); 
});

app.use(passport.initialize());
app.use(passport.session());
passport.use(new LocalStrategy(User.authenticate()));

passport.serializeUser(User.serializeUser());
passport.deserializeUser(User.deserializeUser()); 

// Route
app.get('/home', async (req, res) => {
    const AllListing = await Listing.find({});
  res.render('index.ejs', {AllListing});
});

// New Route
app.get('/home/new' , (req, res) =>{
  if(!req.isAuthenticated()){
    req.flash("success", "You Must be Logged in to the create Listing");
    return res.redirect("/login");
  }
    res.render('new.ejs');
});

//Show Route
app.get("/home/:id", async (req, res) => {
    let { id } = req.params;
    const listing = await Listing.findById(id);
    res.render("show.ejs", { listing });
});

//Create Route
app.post("/home",
     async (req, res) => {  
        const newListing = new Listing(req.body.listing);
        // console.log(req.user);
        newListing.owner = req.user._id;
        await newListing.save();
        req.flash("success", "New Listing Created!");
        res.redirect("/home");
});


//Delete Route
app.delete("/home/:id", async (req, res) => {
    if(!req.isAuthenticated()){
    req.flash("success", "You Must be Logged in to the Delete Listing");
    return res.redirect("/login");
  }
    let { id } = req.params;
    let deletedListing = await Listing.findByIdAndDelete(id);
    console.log(deletedListing);
    res.redirect("/home");
});


// SignUp form
app.get('/signup', (req, res) => {
    res.render("signup.ejs");
});


app.post("/signup", async(req, res)=>{
    let {username, email, password} = req.body;
    const newUser = new User({email, username});
    const registeredUser = await User.register(newUser, password);
    // console.log(registeredUser);  
    req.login(registeredUser, (err) => {
        if(err){
            return next(err);
        }
    })
    req.flash("success", "Welcome to Our Websites!");
    res.redirect("/home");
});


// Login Form
app.get('/login', (Req, res) =>{
  res.render("login.ejs");
});

app.post('/login',passport.authenticate("local",{
    failureRedirect: "/login", 
}),
async (req, res) => {
    // res.send(" You are Logged in!");
    req.flash("success", "You are login!");
    res.redirect('/home');  
}
);

app.get("/logout", (req, res, next) =>{
  req.logout((err) => {
    if(err){
      next(err);
    }
    req.flash("success", "You are logged out!");
    res.redirect('/home');
  })
})


app.listen(port, () => {
  console.log(`Server is running at ${port}`);
});
