const mongoose = require('mongoose');

const employeeSchema = new mongoose.Schema({
  name: { type: String, required: true, index: true },
  email: { type: String, required: true, unique: true, index: true },
  role: { type: String, required: true, index: true },
  department: { type: String, default: '' },
  assessment_submitted: { type: Boolean, default: false },
  submission_date: { type: Date },
  assessment_answers: {
    q1: String, q2: String, q3: String, q4: String, q5: String,
    q6: String, q7: String, q8: String, q9: String, q10: String,
    q11: String, q12: String, q13: String, q14: String, q15: String,
    q16: String, q17: String, q18: String, q19: String, q20: String
  },
  tags: [String],
  mindset: { type: String, default: '' },   // e.g., Growth / Fixed
  attitude: { type: String, default: '' },  // e.g., Positive / Salary-driven
  learning_score: { type: Number, default: 0 } // derived
}, { timestamps: true });

module.exports = mongoose.model('Employee', employeeSchema);
