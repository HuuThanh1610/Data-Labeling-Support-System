import React from "react";
import { useDispatch, useSelector } from "react-redux";
import { updateUserRequest } from "../../../../feature/user/userSlice";
import { toast } from "react-toastify";
import { Formik, Form, Field, ErrorMessage } from "formik";
import * as Yup from "yup";

// Schema validation
const validationSchema = Yup.object({
  email: Yup.string().required("Email is required").email("Invalid email format"),
  fullName: Yup.string()
    .required("Full name is required")
    .min(2, "Full name must be at least 2 characters")
    .max(100, "Full name must be at most 100 characters"),
  password: Yup.string()
    .min(6, "Password must be at least 6 characters")
    .max(50, "Password must be at most 50 characters"),
});

function PopupEditUser({ isOpen, onClose, user, roles }) {
  const dispatch = useDispatch();
  const { loading, error } = useSelector((state) => state.user);

  if (!isOpen || !user) return null;

  const initialValues = {
    email: user.email || "",
    fullName: user.fullName || "",
    password: "",
    roleId:
      user.roleId ||
      roles.find((r) => r.name === user.roleName)?.id ||
      roles[0]?.id ||
      null,
  };

  const handleSubmit = (values, { resetForm }) => {
    // Kiểm tra xem có thay đổi gì không
    const hasChanges =
      values.email !== user.email ||
      values.fullName !== user.fullName ||
      values.roleId !==
        (user.roleId || roles.find((r) => r.name === user.roleName)?.id) ||
      values.password?.trim();

    if (!hasChanges) {
      toast.warning("No changes to save!");
      return;
    }

    const payload = {
      email: values.email,
      fullName: values.fullName,
      roleId: values.roleId,
    };

    // Chỉ gửi password nếu có nhập
    if (values.password?.trim()) {
      payload.password = values.password;
    }

    dispatch(updateUserRequest({ id: user.id, payload }));
    resetForm();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 px-4">
      <div className="w-full max-w-3xl rounded-2xl bg-white shadow-xl border border-slate-100">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
          <div>
            <h3 className="text-lg font-semibold text-slate-900">
              Update account
            </h3>
            <p className="text-xs text-slate-500">
              Editing: {user.username}
            </p>
          </div>
          <button
            onClick={onClose}
            className="text-slate-500 hover:text-slate-800"
          >
            ✕
          </button>
        </div>

        <Formik
          initialValues={initialValues}
          validationSchema={validationSchema}
          onSubmit={handleSubmit}
          enableReinitialize
        >
          {({ isSubmitting, errors, touched }) => (
            <Form className="flex flex-col gap-4 px-6 py-5">
              <div className="flex flex-col gap-1.5">
                <label className="text-sm font-medium text-slate-700">
                  Username
                </label>
                <input
                  disabled
                  value={user.username}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm bg-slate-100 cursor-not-allowed"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-sm font-medium text-slate-700">
                  Email <span className="text-rose-500">*</span>
                </label>
                <Field
                  name="email"
                  type="email"
                  placeholder="Enter email"
                  className={`rounded-xl border px-4 py-2 text-sm focus:outline-none focus:ring-2 ${
                    errors.email && touched.email
                      ? "border-rose-300 focus:ring-rose-400"
                      : "border-slate-200 focus:ring-indigo-400"
                  }`}
                />
                <ErrorMessage
                  name="email"
                  component="div"
                  className="text-xs text-rose-600"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-sm font-medium text-slate-700">
                  Full name <span className="text-rose-500">*</span>
                </label>
                <Field
                  name="fullName"
                  type="text"
                  placeholder="Enter full name"
                  className={`rounded-xl border px-4 py-2 text-sm focus:outline-none focus:ring-2 ${
                    errors.fullName && touched.fullName
                      ? "border-rose-300 focus:ring-rose-400"
                      : "border-slate-200 focus:ring-indigo-400"
                  }`}
                />
                <ErrorMessage
                  name="fullName"
                  component="div"
                  className="text-xs text-rose-600"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-sm font-medium text-slate-700">
                  Password{" "}
                  <span className="text-slate-500 text-xs font-normal">
                    (Leave blank to keep current password)
                  </span>
                </label>
                <Field
                  name="password"
                  type="password"
                  placeholder="Enter new password (optional)"
                  className={`rounded-xl border px-4 py-2 text-sm focus:outline-none focus:ring-2 ${
                    errors.password && touched.password
                      ? "border-rose-300 focus:ring-rose-400"
                      : "border-slate-200 focus:ring-indigo-400"
                  }`}
                />
                <ErrorMessage
                  name="password"
                  component="div"
                  className="text-xs text-rose-600"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-sm font-medium text-slate-700">
                  Role <span className="text-rose-500">*</span>
                </label>
                <Field
                  as="select"
                  name="roleId"
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400 disabled:bg-slate-50"
                  disabled={loading || !roles.length}
                >
                  {roles.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name}
                    </option>
                  ))}
                </Field>
              </div>

              {error && (
                <div className="text-sm text-rose-600 bg-rose-50 border border-rose-100 rounded-xl px-3 py-2">
                  {error}
                </div>
              )}

              <div className="flex gap-3 pt-2">
                <button
                  type="submit"
                  disabled={loading || isSubmitting}
                  className={`flex-1 rounded-xl px-4 py-2 font-semibold text-white transition ${
                    loading || isSubmitting
                      ? "bg-indigo-300 cursor-not-allowed"
                      : "bg-indigo-600 hover:bg-indigo-700"
                  }`}
                >
                  Save changes
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-xl px-4 py-2 font-semibold border border-slate-200 text-slate-700 hover:border-indigo-300 hover:text-indigo-700 transition"
                >
                  Cancel
                </button>
              </div>
            </Form>
          )}
        </Formik>
      </div>
    </div>
  );
}

export default PopupEditUser;

