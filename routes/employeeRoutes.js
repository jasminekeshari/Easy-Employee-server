const express = require('express');
const router = express.Router();
const controller = require('../controllers/employeeController');

// keep export route above param route so '/export/csv' not treated as :id
router.get('/export/csv', controller.exportCsv);
router.get('/_departments', controller.getDepartments);
router.get('/', controller.getEmployees);
router.post('/', controller.addEmployee);
router.get('/:id', controller.getEmployeeById);
router.put('/:id', controller.updateEmployee);
router.delete('/:id', controller.deleteEmployee);

module.exports = router;
