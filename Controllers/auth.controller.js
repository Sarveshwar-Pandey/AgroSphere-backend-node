
const bcrypt = require('bcrypt');
const UserModel = require('../Models/user.model')
const jwt = require('jsonwebtoken')

const signup = async (req, res) =>{
  try{
    const {name, email, password, role, adminCode} = req.body;
    const user = await UserModel.findOne({email});
    if(user){
      return res.status(409)
      .json({message: "User already exist!", success: false})
    }
    const ADMIN_CODE = 'Maihoonadmin$123';
    const safeRole = role === 'admin' && adminCode === ADMIN_CODE ? 'admin' : 'farmer';
    const userModel = new UserModel({name, email, password, role: safeRole});
    userModel.password = await bcrypt.hash(password, 10);
    await userModel.save();
    res.status(201)
      .json({
        message: "Signup successfully",
        success: true,
        user: {
          id: userModel._id,
          name: userModel.name,
          email: userModel.email,
          role: userModel.role,
          verification: userModel.verification
        }
      })
  }catch(err){
    res.status(500)
      .json({
        message: "Internal server error",
        success: false
      })
  }
}

const login = async (req, res) =>{
  try{
    const {email, password} = req.body;
    const user = await UserModel.findOne({email});
    const errorMessage = "Auth failed or password is wrong!";
    if(!user){
      return res.status(403)
      .json({message: errorMessage, success: false})
    }
    const isPassword = await bcrypt.compare(password, user.password);
    if(!isPassword){
      return res.status(403)
      .json({message: errorMessage, success: false})
    }
    const jwtToken = jwt.sign(
      {email: user.email, name: user.name, _id: user._id, id: user._id, role: user.role},
      process.env.JWT_SECRET,
      {expiresIn: '1d'}
    )
    res.status(200)
      .json({
        message: "Loggedin successfully",
        success: true,
        jwtToken,
        email,
        name: user.name,
        role: user.role,
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          role: user.role,
          verification: user.verification
        }
      })
  }catch(err){
    res.status(500)
      .json({
        message: "Internal server error",
        success: false
      })
  }
}

module.exports = {
  signup,
  login
}