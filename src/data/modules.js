// Curriculum order: each module builds only on the ones before it.
// `steps` are the lesson step titles (the lessons themselves hold the content).
export const modules = [
  {
    id: 1,
    title: "Vectors",
    description: "Arrows with a length and a direction: reading coordinates, length, scaling, adding and the dot product.",
    icon: "vector",
    color: "#3B82F6",
    steps: ["What is a vector?", "Reading the numbers", "How long is it?", "Scaling a vector", "Adding: tip to tail", "Adding with numbers", "The dot product", "What the number means", "Explore freely"],
  },
  {
    id: 2,
    title: "Span and Basis",
    description: "Combine vectors to reach new points: linear combinations, span, independence and basis.",
    icon: "vector",
    color: "#6366F1",
    steps: ["Scaling one vector", "Combining two vectors", "The span", "When the span collapses", "Independent or not", "A basis", "A third vector", "Explore"],
  },
  {
    id: 3,
    title: "Linear Transformations",
    description: "See how a matrix moves the whole plane: rotation, stretch, shear and reflection.",
    icon: "transform",
    color: "#8B5CF6",
    steps: ["Moving the whole plane", "Follow î and ĵ", "The matrix records where they land", "Spinning without stretching", "Stretching and flipping", "Slanting without squashing", "Mirror flips", "How much area changes", "Two steps in one", "Order matters", "Your turn: experiment"],
  },
  {
    id: 4,
    title: "Matrix Multiplication",
    description: "Multiply a matrix by a vector and by another matrix, and see why the order matters.",
    icon: "matrix",
    color: "#EC4899",
    steps: ["A matrix moves a vector", "Row times column", "Two moves in a row", "The columns of AB", "Order matters", "The identity", "Explore"],
  },
  {
    id: 5,
    title: "Determinants",
    description: "One number that says how much a matrix scales area, and whether it flips the plane.",
    icon: "determinant",
    color: "#10B981",
    steps: ["Area of the unit square", "The parallelogram", "The formula", "Zero area", "Negative area: a flip", "Explore"],
  },
  {
    id: 6,
    title: "Systems and Inverses",
    description: "Solve two equations as two lines, by elimination and with the inverse matrix that undoes a transformation.",
    icon: "inverse",
    color: "#F59E0B",
    steps: ["One equation, one line", "Two lines, one point", "Elimination", "No solution or infinitely many", "The column picture", "The inverse undoes A", "Explore"],
  },
  {
    id: 7,
    title: "Projections",
    description: "Cast a vector's shadow onto a line, find the closest point, and build perpendicular bases with Gram-Schmidt.",
    icon: "projection",
    color: "#14B8A6",
    steps: ["Perpendicular vectors", "A shadow on a line", "The leftover is perpendicular", "The formula", "The closest point", "Gram-Schmidt", "Unit length", "Explore"],
  },
  {
    id: 8,
    title: "Eigenvectors",
    description: "Find the special directions a matrix only stretches, and how much it stretches them.",
    icon: "eigen",
    color: "#A855F7",
    steps: ["Most vectors change direction", "Special directions", "Sweep around the circle", "The eigenvalue is the stretch", "Flips and squashes", "Rotations have none", "Computing them", "Explore"],
  },
  {
    id: 9,
    title: "SVD",
    description: "Every matrix is a rotation, a stretch and another rotation; keep the biggest stretches to compress images.",
    icon: "svd",
    color: "#EF4444",
    steps: ["Circle to ellipse", "Three simple moves", "The singular values", "The directions", "Compression", "Explore"],
  },
].map((m, i) => ({
  ...m,
  prerequisites: i === 0 ? [] : [m.id - 1],
  unlockCondition: i === 0 ? () => true : (progress) => progress[m.id - 1]?.completed,
  // Kept for older components that read guidedSteps.
  guidedSteps: m.steps.map((title, k) => ({ id: `${m.id}.${k + 1}`, title, description: '', formula: '' })),
}));

export const getModuleById = (id) => modules.find((m) => m.id === id);
export const getNextModule = (id) => modules.find((m) => m.id === id + 1) || null;
export const getPreviousModule = (id) => modules.find((m) => m.id === id - 1) || null;
export const isModuleUnlocked = (id, progress = {}) => {
  const mod = getModuleById(id);
  return mod ? mod.unlockCondition(progress) : false;
};
export const moduleIndex = Object.fromEntries(modules.map((m) => [m.id, m]));
