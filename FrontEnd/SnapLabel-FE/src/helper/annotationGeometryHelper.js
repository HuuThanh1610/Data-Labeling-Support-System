// Chuyển giá trị bất kỳ về số hữu hạn; nếu không hợp lệ thì dùng fallback.
const toFiniteNumber = (value, fallback = 0) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
};

// Chuyển giá trị về số dương (>0); dùng cho width/height/scale để tránh chia 0.
const toPositiveNumber = (value, fallback = 1) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
};

// Công thức kẹp giá trị vào đoạn [min, max].
export const clampValue = (value, min, max) =>
  Math.min(max, Math.max(min, value));

// Các offset label dùng chung để Fabric canvas và SVG overlay hiển thị đồng nhất.
export const BOX_LABEL_TOP_OFFSET = 20;
export const BOX_LABEL_BOTTOM_OFFSET = 4;
export const POLYGON_LABEL_TOP_OFFSET = 20;
export const POLYGON_CANVAS_LABEL_TOP_OFFSET = 19;
export const POLYGON_LABEL_BOTTOM_OFFSET = 5;

// Công thức "object-contain + center":
// scale = min(containerW/imageW, containerH/imageH)
// offsetX/Y = canh giữa phần ảnh đã scale trong container.
export const getContainImageTransform = ({
  containerWidth,
  containerHeight,
  imageWidth,
  imageHeight,
}) => {
  const safeContainerWidth = Math.max(0, toFiniteNumber(containerWidth, 0));
  const safeContainerHeight = Math.max(0, toFiniteNumber(containerHeight, 0));
  const safeImageWidth = toPositiveNumber(imageWidth, 1);
  const safeImageHeight = toPositiveNumber(imageHeight, 1);

  const scale = Math.min(
    safeContainerWidth / safeImageWidth,
    safeContainerHeight / safeImageHeight,
  );

  const renderedWidth = safeImageWidth * scale;
  const renderedHeight = safeImageHeight * scale;
  const offsetX = (safeContainerWidth - renderedWidth) / 2;
  const offsetY = (safeContainerHeight - renderedHeight) / 2;

  return {
    scale,
    scaleX: scale,
    scaleY: scale,
    renderedWidth,
    renderedHeight,
    offsetX,
    offsetY,
  };
};

// Rút trích bộ transform ảnh từ imageRef:
// - scaleX/scaleY: hệ số phóng ảnh
// - offsetX/offsetY: vị trí ảnh trong canvas
// - renderedWidth/Height: kích thước ảnh sau scale
export const getImageTransformFromRef = (imageRef) => {
  const width = toPositiveNumber(imageRef?.width, 1);
  const height = toPositiveNumber(imageRef?.height, 1);
  const scaleX = toPositiveNumber(imageRef?.scaleX ?? imageRef?.scale, 1);
  const scaleY = toPositiveNumber(imageRef?.scaleY ?? imageRef?.scale, 1);
  const offsetX = toFiniteNumber(imageRef?.offsetX, 0);
  const offsetY = toFiniteNumber(imageRef?.offsetY, 0);

  return {
    width,
    height,
    scaleX,
    scaleY,
    scale: scaleX,
    offsetX,
    offsetY,
    renderedWidth: width * scaleX,
    renderedHeight: height * scaleY,
  };
};

// Đổi tọa độ rect từ hệ ảnh gốc (pixel) sang hệ canvas:
// canvasLeft = offsetX + x * scaleX
// canvasTop = offsetY + y * scaleY
export const imageRectToCanvasRect = (rect, imageRef) => {
  const { scaleX, scaleY, offsetX, offsetY } = getImageTransformFromRef(imageRef);

  return {
    left: offsetX + toFiniteNumber(rect?.x, 0) * scaleX,
    top: offsetY + toFiniteNumber(rect?.y, 0) * scaleY,
    width: toFiniteNumber(rect?.width, 0) * scaleX,
    height: toFiniteNumber(rect?.height, 0) * scaleY,
  };
};

// Đổi tọa độ rect từ hệ canvas về hệ ảnh gốc (pixel):
// x = (left - offsetX) / scaleX
// y = (top - offsetY) / scaleY
export const canvasRectToImageRect = (rect, imageRef) => {
  const { scaleX, scaleY, offsetX, offsetY } = getImageTransformFromRef(imageRef);

  return {
    x: (toFiniteNumber(rect?.left, 0) - offsetX) / scaleX,
    y: (toFiniteNumber(rect?.top, 0) - offsetY) / scaleY,
    width: toFiniteNumber(rect?.width, 0) / scaleX,
    height: toFiniteNumber(rect?.height, 0) / scaleY,
  };
};

// Kẹp rect trong biên ảnh:
// - x,y không vượt ra ngoài ảnh
// - width,height tối thiểu minWidth/minHeight
// - width,height tối đa để cạnh phải/dưới không vượt biên.
export const clampRectToImageBounds = (
  rect,
  imageRef,
  { minWidth = 1, minHeight = 1 } = {},
) => {
  const { width: imageWidth, height: imageHeight } =
    getImageTransformFromRef(imageRef);

  const boundedX = clampValue(toFiniteNumber(rect?.x, 0), 0, imageWidth - 1);
  const boundedY = clampValue(toFiniteNumber(rect?.y, 0), 0, imageHeight - 1);

  return {
    x: boundedX,
    y: boundedY,
    width: clampValue(
      toFiniteNumber(rect?.width, 0),
      minWidth,
      imageWidth - boundedX,
    ),
    height: clampValue(
      toFiniteNumber(rect?.height, 0),
      minHeight,
      imageHeight - boundedY,
    ),
  };
};

// Đổi một điểm từ hệ ảnh gốc sang hệ canvas.
export const imagePointToCanvasPoint = (point, imageRef) => {
  const { scaleX, scaleY, offsetX, offsetY } = getImageTransformFromRef(imageRef);
  return {
    x: offsetX + toFiniteNumber(point?.x, 0) * scaleX,
    y: offsetY + toFiniteNumber(point?.y, 0) * scaleY,
  };
};

// Đổi một điểm từ hệ canvas về hệ ảnh gốc.
// Nếu clampToImage=true thì tiếp tục kẹp điểm trong [0..width-1], [0..height-1].
export const canvasPointToImagePoint = (
  point,
  imageRef,
  { clampToImage = false } = {},
) => {
  const { width, height, scaleX, scaleY, offsetX, offsetY } =
    getImageTransformFromRef(imageRef);

  const x = (toFiniteNumber(point?.x, 0) - offsetX) / scaleX;
  const y = (toFiniteNumber(point?.y, 0) - offsetY) / scaleY;

  if (!clampToImage) return { x, y };

  const maxX = Math.max(1, width - 1);
  const maxY = Math.max(1, height - 1);
  return {
    x: clampValue(x, 0, maxX),
    y: clampValue(y, 0, maxY),
  };
};

// Lấy biên ảnh đang render trên canvas/container sau khi đã apply scale + offset.
export const getImageBoundsFromRef = (imageRef) => {
  if (!imageRef) return null;
  const { offsetX, offsetY, renderedWidth, renderedHeight } =
    getImageTransformFromRef(imageRef);
  return {
    left: offsetX,
    top: offsetY,
    right: offsetX + renderedWidth,
    bottom: offsetY + renderedHeight,
  };
};

// Kiểm tra một điểm có nằm trong vùng bounds hay không.
export const isPointInsideBounds = (point, bounds) => {
  if (!point || !bounds) return false;
  return (
    point.x >= bounds.left &&
    point.x <= bounds.right &&
    point.y >= bounds.top &&
    point.y <= bounds.bottom
  );
};

// Kẹp tọa độ điểm vào trong bounds (dùng cho drag/move để không vượt biên ảnh).
export const clampPointToBounds = (point, bounds) => {
  if (!point || !bounds) return point;
  return {
    x: clampValue(point.x, bounds.left, bounds.right),
    y: clampValue(point.y, bounds.top, bounds.bottom),
  };
};
