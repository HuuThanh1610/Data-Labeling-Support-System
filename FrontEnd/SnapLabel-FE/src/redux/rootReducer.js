import { combineReducers } from "redux";
import authReducer from "../feature/auth/authSlice";
import userReducer from "../feature/user/userSlice";
import projectReducer from "../feature/project/projectSlice";
import annotatorReducer from "../feature/annotator/annotatorSlice";
import reviewerReducer from "../feature/reviewer/reviewerSlice";

const rootReducer = combineReducers({
  auth: authReducer,
  user: userReducer,
  project: projectReducer,
  annotator: annotatorReducer,
  reviewer: reviewerReducer,
});

export default rootReducer;
