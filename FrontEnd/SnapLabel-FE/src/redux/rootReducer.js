import { combineReducers } from "redux";
import authReducer from "../feature/auth/authSlice";
import userReducer from "../feature/user/userSlice";
import projectReducer from "../feature/project/projectSlice";

const rootReducer = combineReducers({
  auth: authReducer,
  user: userReducer,
  project: projectReducer,
});

export default rootReducer;
