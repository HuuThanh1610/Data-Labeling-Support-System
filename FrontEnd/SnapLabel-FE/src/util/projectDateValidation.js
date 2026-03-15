export const MIN_PROJECT_DURATION_MS = 24 * 60 * 60 * 1000;

const pad = (value) => String(value).padStart(2, "0");

export const toDateTimeLocalValue = (value) => {
  if (!value) return "";

  const date = value instanceof Date ? new Date(value.getTime()) : new Date(value);
  if (Number.isNaN(date.getTime())) return "";

  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(
    date.getDate(),
  )}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
};

const getRoundedUpCurrentMinuteDate = () => {
  const now = new Date();
  const rounded = new Date(now.getTime());

  rounded.setSeconds(0, 0);
  if (now.getSeconds() > 0 || now.getMilliseconds() > 0) {
    rounded.setMinutes(rounded.getMinutes() + 1);
  }

  return rounded;
};

export const getCurrentProjectDateTimeValue = () =>
  toDateTimeLocalValue(getRoundedUpCurrentMinuteDate());

const getCurrentProjectDateTimeMs = () => getRoundedUpCurrentMinuteDate().getTime();

export const getMinProjectEndDateTimeValue = (
  startDateValue,
  currentDateTimeValue = null,
) => {
  const currentTime = currentDateTimeValue
    ? new Date(currentDateTimeValue).getTime()
    : getCurrentProjectDateTimeMs();
  const startTime = new Date(startDateValue).getTime();

  if (Number.isNaN(startTime)) {
    return toDateTimeLocalValue(new Date(currentTime));
  }

  return toDateTimeLocalValue(
    new Date(Math.max(currentTime, startTime + MIN_PROJECT_DURATION_MS)),
  );
};

export const hasMinimumProjectDuration = (startDateValue, endDateValue) => {
  const startTime = new Date(startDateValue).getTime();
  const endTime = new Date(endDateValue).getTime();

  if (Number.isNaN(startTime) || Number.isNaN(endTime)) {
    return false;
  }

  return endTime - startTime >= MIN_PROJECT_DURATION_MS;
};

export const isProjectDateTimeBeforeCurrent = (dateTimeValue) => {
  const selectedTime = new Date(dateTimeValue).getTime();
  if (Number.isNaN(selectedTime)) {
    return false;
  }

  return selectedTime < getCurrentProjectDateTimeMs();
};
