import { combineReducers } from "redux";
import authReducer from "../feature/auth/authSlice";
import userReducer from "../feature/user/userSlice";
import projectReducer from "../feature/project/projectSlice";
import annotatorReducer from "../feature/annotator/annotatorSlice";
import reviewerReducer from "../feature/reviewer/reviewerSlice";
import errorTypeReducer from "../feature/errorType/errorTypeSlice";
import managerDashboardReducer from "../feature/managerDashboard/managerDashboardSlice";

const rootReducer = combineReducers({
  auth: authReducer,
  user: userReducer,
  project: projectReducer,
  annotator: annotatorReducer,
  reviewer: reviewerReducer,
  errorType: errorTypeReducer,
  managerDashboard: managerDashboardReducer,
});

export default rootReducer;
