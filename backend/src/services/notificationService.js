import Notification from "../models/Notification.js";

export const createNotification = async({
    recipient,
    sender = null,
    type,
    message,
    task=null,
    project=null
})=> {
    try{
        if(!recipient || !type || !message){
            return null;
        }

        if(
            sender && recipient.toString() === sender.toString()
        ){
            return null;
        }

        return await Notification.create({
            recipient,sender,type,message,task,project
        })
    }catch(error){
        console.log("Notification creation failed:",error.message);
        return null;
    }
};