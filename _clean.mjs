import mongoose from 'mongoose'; import dotenv from 'dotenv'; dotenv.config({path:'./backend/.env'});
await mongoose.connect(process.env.MONGO_URI);
const User=mongoose.connection.collection('users');
const Donation=mongoose.connection.collection('fooddonations');
const Notif=mongoose.connection.collection('notifications');
const u=await User.findOne({email:/^smoke\d+@test\.com$/},{sort:{createdAt:-1}});
if(u){ await Donation.deleteMany({donor:u._id}); await Notif.deleteMany({user:u._id}); await User.deleteOne({_id:u._id}); console.log('cleaned'); } else console.log('no user');
await mongoose.disconnect();
