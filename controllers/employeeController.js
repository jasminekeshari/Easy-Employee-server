const Employee = require('../models/Employee');
const { Parser } = require('json2csv');

/**
 * Build filter object from query params
 */
const buildFilter = (q) => {
  const filter = {};
  const { search, mindset, attitude, department, submitted, role, tags } = q;

  if (search) {
    const r = new RegExp(search, 'i');
    filter.$or = [
      { name: r },
      { email: r },
      { role: r },
      { department: r },
      { 'assessment_answers.q1': r },
      { 'assessment_answers.q20': r },
      { tags: r }
    ];
  }
  if (mindset) filter.mindset = mindset;
  if (attitude) filter.attitude = attitude;
  if (department) filter.department = department;
  if (role) filter.role = role;
  if (typeof submitted !== 'undefined') {
    if (submitted === 'true') filter.assessment_submitted = true;
    else if (submitted === 'false') filter.assessment_submitted = false;
  }
  if (tags) {
    const list = tags.split(',').map(t => t.trim()).filter(Boolean);
    if (list.length) filter.tags = { $in: list };
  }
  return filter;
};

/**
 * GET /api/employees
 * supports: search, mindset, attitude, department, submitted, role, tags
 * supports sorting: sortBy=name|submission_date|learning_score, order=asc|desc
 * supports pagination: page, limit
 */
const getEmployees = async (req, res) => {
  try {
    const filter = buildFilter(req.query);

    // sorting
    let sort = { createdAt: -1 };
    const { sortBy, order } = req.query;
    if (sortBy) {
      const ord = order === 'asc' ? 1 : -1;
      if (sortBy === 'name') sort = { name: ord };
      else if (sortBy === 'submission_date') sort = { submission_date: ord };
      else if (sortBy === 'learning_score') sort = { learning_score: ord };
      else sort = { [sortBy]: ord };
    }

    // pagination
    const page = Math.max(parseInt(req.query.page) || 1, 1);
    const limit = Math.min(parseInt(req.query.limit) || 50, 500);
    const skip = (page - 1) * limit;

    const [items, total] = await Promise.all([
      Employee.find(filter).sort(sort).skip(skip).limit(limit).lean(),
      Employee.countDocuments(filter)
    ]);

    res.json({ total, page, limit, items });
  } catch (err) {
    console.error('getEmployees error', err);
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

// GET /api/employees/:id
const getEmployeeById = async (req, res) => {
  try {
    const emp = await Employee.findById(req.params.id).lean();
    if (!emp) return res.status(404).json({ message: 'Employee not found' });
    res.json(emp);
  } catch (err) {
    console.error('getEmployeeById error', err);
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

// POST /api/employees
const addEmployee = async (req, res) => {
  try {
    const payload = req.body || {};

    // compute small derived fields from assessment answers
    const tags = payload.tags || [];
    let learning_score = payload.learning_score || 0;
    if (payload.assessment_answers) {
      const q16 = payload.assessment_answers.q16 || '';
      const q17 = payload.assessment_answers.q17 || '';
      if (/learn|course|practice|workshop/i.test(q16)) learning_score += 5;
      if (/learn|course|practice|workshop/i.test(q17)) learning_score += 5;
      const q1 = payload.assessment_answers.q1 || '';
      if (/AI|machine learning|ml/i.test(q1) && !tags.includes('AI Enthusiast')) tags.push('AI Enthusiast');
    }

    if (payload.assessment_submitted && !payload.submission_date) payload.submission_date = new Date();

    const newEmp = new Employee({
      ...payload,
      tags,
      learning_score
    });

    const saved = await newEmp.save();
    res.status(201).json(saved);
  } catch (err) {
    console.error('addEmployee error', err);
    // if duplicate email or validation, Mongoose will throw -> return 400
    res.status(400).json({ message: 'Bad request', error: err.message });
  }
};

// PUT /api/employees/:id
const updateEmployee = async (req, res) => {
  try {
    const updated = await Employee.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!updated) return res.status(404).json({ message: 'Employee not found' });
    res.json(updated);
  } catch (err) {
    console.error('updateEmployee error', err);
    res.status(400).json({ message: 'Bad request', error: err.message });
  }
};

// DELETE /api/employees/:id
const deleteEmployee = async (req, res) => {
  try {
    const removed = await Employee.findByIdAndDelete(req.params.id);
    if (!removed) return res.status(404).json({ message: 'Employee not found' });
    res.json({ message: 'Employee deleted' });
  } catch (err) {
    console.error('deleteEmployee error', err);
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

// GET /api/employees/export/csv  -> returns CSV file
const exportCsv = async (req, res) => {
  try {
    const filter = buildFilter(req.query);
    const items = await Employee.find(filter).lean();

    if (!items || !items.length) {
      return res.status(404).json({ message: 'No employees to export' });
    }

    const fields = [
      { label: 'Name', value: 'name' },
      { label: 'Email', value: 'email' },
      { label: 'Role', value: 'role' },
      { label: 'Department', value: 'department' },
      { label: 'Submitted', value: row => row.assessment_submitted ? 'Yes' : 'No' },
      { label: 'Submission Date', value: row => row.submission_date ? new Date(row.submission_date).toISOString() : '' },
      { label: 'Tags', value: row => (row.tags || []).join('; ') }
    ];
    const parser = new Parser({ fields });
    const csv = parser.parse(items);

    res.setHeader('Content-Disposition', 'attachment; filename=employees.csv');
    res.setHeader('Content-Type', 'text/csv');
    res.status(200).send(csv);
  } catch (err) {
    console.error('exportCsv error', err);
    res.status(500).json({ message: 'Export failed', error: err.message });
  }
};

// GET /api/employees/_departments  -> return distinct departments
const getDepartments = async (req, res) => {
  try {
    const deps = await Employee.distinct('department', {});
    res.json(deps.filter(Boolean));
  } catch (err) {
    console.error('getDepartments error', err);
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

module.exports = {
  getEmployees,
  getEmployeeById,
  addEmployee,
  updateEmployee,
  deleteEmployee,
  exportCsv,
  getDepartments
};
