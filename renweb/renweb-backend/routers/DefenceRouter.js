const e = require("express");
const SqlString = require("sqlstring");
const Atrack = require("../common/ActionTracker");
const ActionTracker = new Atrack();

class DefenceRouter {
  constructor(app, db) {
    this.getDefenseCustomers(app,db);
    this.getCablePurchaseOrdersForContract(app,db);
    this.getRepairPurchaseOrdersForContract(app,db);
    this.getAllWorkOrderStages(app,db);
    this.getAllJobTypes(app,db);
  }

  getAllJobTypes(app,db){
    app.get("/getAllJobTypes", (req,res) => {

      let selectQuery = `SELECT json_agg(jTs) AS "jobTypes" FROM (SELECT job_type_id AS ID, job_type AS name FROM customers.job_types) jTs`

      db.query(selectQuery, (err,data) => {
        if (err) {
          res.json({
            success: false,
            msg: "An error occurred while querying all job types - " + err,
          })
        } else {
          res.json({
            success: true,
            jobTypes: data.rows[0].jobTypes,
          })
        }
      })
    })
  }

  getAllWorkOrderStages(app,db){
    app.get("/getAllWorkOrderStages", (req,res) => {

      let selectQuery = `SELECT json_agg(wSs) AS "workOrderStages" FROM (SELECT stage_id AS id, stage_name AS name FROM revenue_generation.unit_action_routing_stages) wSs`

      db.query(selectQuery, (err,data) => {
        if (err) {
          res.json({
            success: false,
            msg: "An error occurred while querying all of the different work order stages - " + err,
          })
        } else {
          res.json({
            success: true,
            workOrderStages: data.rows[0].workOrderStages,
          })
        }
      })
    })
  }

  getRepairPurchaseOrdersForContract(app,db){
    app.post("/getRepairPurchaseOrdersForContract", (req,res) => {
      let contractID = req.body.contractID

      let selectQuery = `SELECT json_agg(CPOs) AS "repairPurchaseOrders" FROM (SELECT customer_order_id AS id, 
        price AS price, quantity AS quantity, shipping_date AS "shippingDate", order_date AS "orderDate", purchase_order AS "pO", notes AS notes, 
        (SELECT row_to_json(ba) FROM (SELECT address_id AS id, CONCAT(suite, ' ',street_1, ' ',street_2, ' ',city, ' ',state_province, ' ',country, ' ',postal_code) AS name 
        FROM organization.addresses WHERE address_id = cos.billing_address_id AND address_type_id = 1) ba) AS "billingAddress", 
        (SELECT row_to_json(sa) FROM (SELECT address_id AS id, CONCAT(suite, ' ',street_1, ' ',street_2, ' ',city, ' ',state_province, ' ',country, ' ',postal_code) AS name 
        FROM organization.addresses WHERE address_id = cos.shipping_address_id AND address_type_id = 2) sa) AS "shippingAddress", 
        (SELECT json_agg(wOs) FROM (SELECT 
          work_order_id AS id, serial_number AS "serialNumber", creation_date AS "creationDate", work_order_name AS "workOrderName", expected_completion_date AS "expectedCompletionDate", priority AS priority, 
          (SELECT row_to_json(cS) FROM (SELECT stage_id AS id, stage_name AS name FROM revenue_generation.unit_action_routing_stages WHERE stage_id = wos.current_stage_id) cS) AS "currentStage", 
          (SELECT row_to_json(jT) FROM (SELECT job_type_id AS id, job_type AS name FROM customers.job_types WHERE job_type_id = wos.job_type_id) jT) AS "jobType", 
          (SELECT row_to_json(emp) FROM (SELECT CONCAT(first_name, ' ', last_name) AS "fullName" FROM organization.employees WHERE employee_id = wos.last_touched_by) emp) AS "lastTouchedBy" 
        FROM revenue_generation.work_orders wos WHERE customer_order_id = cos.customer_order_id) wOs) 
        AS "workOrders" FROM sales.customer_orders cos WHERE contract_id = `+contractID.toString()+` AND customer_order_id IN 
        (SELECT customer_order_id FROM revenue_generation.work_orders WHERE job_type_id = (SELECT job_type_id FROM customers.job_types WHERE job_type = 'Repair') ) ) CPOs`

      console.log(selectQuery)
      
      db.query(selectQuery, (err,data) => {
        if (err) {
          res.json({
            success: false,
            msg: "An error occurred while querying purchase orders for the selected contract associated with repairs - " + err,
          })
        } else {
          res.json({
            success: true,
            repairPurchaseOrders: data.rows[0].repairPurchaseOrders,
          })
        }
      })
    })
  }

  getCablePurchaseOrdersForContract(app,db){
    app.post("/getCablePurchaseOrdersForContract", (req,res) => {
      let contractID = req.body.contractID

      let selectQuery = `SELECT json_agg(CPOs) AS "cablePurchaseOrders" FROM (SELECT customer_order_id AS id, 
        price AS price, quantity AS quantity, shipping_date AS "shippingDate", order_date AS "orderDate", purchase_order AS "pO", notes AS notes, 
        (SELECT row_to_json(ba) FROM (SELECT address_id AS id, CONCAT(suite, ' ',street_1, ' ',street_2, ' ',city, ' ',state_province, ' ',country, ' ',postal_code) AS name 
        FROM organization.addresses WHERE address_id = cos.billing_address_id AND address_type_id = 1) ba) AS "billingAddress", 
        (SELECT row_to_json(sa) FROM (SELECT address_id AS id, CONCAT(suite, ' ',street_1, ' ',street_2, ' ',city, ' ',state_province, ' ',country, ' ',postal_code) AS name 
        FROM organization.addresses WHERE address_id = cos.shipping_address_id AND address_type_id = 2) sa) AS "shippingAddress", 
        (SELECT json_agg(wOs) FROM (SELECT 
          work_order_id AS id, serial_number AS "serialNumber", creation_date AS "creationDate", work_order_name AS "workOrderName", expected_completion_date AS "expectedCompletionDate", priority AS priority, 
          (SELECT row_to_json(cS) FROM (SELECT stage_id AS id, stage_name AS name FROM revenue_generation.unit_action_routing_stages WHERE stage_id = wos.current_stage_id) cS) AS "currentStage", 
          (SELECT row_to_json(jT) FROM (SELECT job_type_id AS id, job_type AS name FROM customers.job_types WHERE job_type_id = wos.job_type_id) jT) AS "jobType", 
          (SELECT row_to_json(emp) FROM (SELECT CONCAT(first_name, ' ', last_name) AS "fullName" FROM organization.employees WHERE employee_id = wos.last_touched_by) emp) AS "lastTouchedBy" 
        FROM revenue_generation.work_orders wos WHERE customer_order_id = cos.customer_order_id) wOs) 
        AS "workOrders" FROM sales.customer_orders cos WHERE contract_id = `+contractID.toString()+` AND customer_order_id IN 
        (SELECT customer_order_id FROM revenue_generation.work_orders WHERE job_type_id = (SELECT job_type_id FROM customers.job_types WHERE job_type = 'Cable') ) ) CPOs`
      
      db.query(selectQuery, (err,data) => {
        if (err) {
          res.json({
            success: false,
            msg: "An error occurred while querying purchase orders for the selected contract associated with cables - " + err,
          })
        } else {
          res.json({
            success: true,
            cablePurchaseOrders: data.rows[0].cablePurchaseOrders,
          })
        }
      })
    })
  }

  getDefenseCustomers(app,db){
    app.get("/getDefenseCustomers", (req,res) => {
      let selectQuery = `SELECT json_agg(DCs) AS "defenseCustomers" FROM (SELECT customer_id AS id, customer_name AS name FROM customers.customers 
        WHERE customer_type_id = (SELECT customer_type_id FROM customers.customer_types WHERE customer_type = 'Defense')) DCs`

      db.query(selectQuery, (err,data) => {
        if (err){
          res.json({
            success: false,
            msg: "An error occurred while querying all defense customers - " + err,
          })
        } else {
          res.json({
            success: true,
            defenseCustomers: data.rows[0].defenseCustomers,
          })
        }
      })
    })
  }
  
}

module.exports = DefenceRouter;
