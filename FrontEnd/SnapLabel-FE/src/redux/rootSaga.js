import { all, fork } from "redux-saga/effects";
import { watchAuth } from "../feature/auth/authSaga";
import { watchUser } from "../feature/user/userSaga";
import { watchProject } from "../feature/project/projectSaga";
import { watchAnnotator } from "../feature/annotator/annotatorSaga";
import { watchReviewer } from "../feature/reviewer/reviewerSaga";
import { watchErrorType } from "../feature/errorType/errorTypeSaga";
import { watchManagerDashboard } from "../feature/managerDashboard/managerDashboardSaga";

// Root Saga
export default function* rootSaga() {
  yield all([
    fork(watchAuth),
    fork(watchUser),
    fork(watchProject),
    fork(watchAnnotator),
    fork(watchReviewer),
    fork(watchErrorType),
    fork(watchManagerDashboard),
  ]);
}
