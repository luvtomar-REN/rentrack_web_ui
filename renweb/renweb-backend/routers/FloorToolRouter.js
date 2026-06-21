const e = require("express");
const SqlString = require("sqlstring");
const Atrack = require("../common/ActionTracker");
const ActionTracker = new Atrack();

class FloorToolRouter {
  constructor(app, db) {
    this.lookUpQuery(app,db);
    this.getStage(app,db);
  }

  getStage(app,db){
    app.post("/getStage", (req,res) => {

      let wO = req.body.wO

      let query = `SELECT stage_name FROM revenue_generation.unit_action_routing_stages WHERE stage_id = (SELECT current_stage_id FROM revenue_generation.work_orders WHERE work_order_name = '`+wO+`')`

      db.query(query, (err,data) => {
        if (err){
          res.json({
            success: false,
            msg: "An error occurred while querying the current stage name of the selected order - " + err,
          })
        } else {
          res.json({
            success: true,
            currentStage: data.rows[0].stage_name,
          })
        }
      })
    })
  }

  lookUpQuery(app,db){
    app.post("/lookUpQuery", (req,res) => {

      let roNum = req.body.roNum
      let wo = req.body.wo
      let sku = req.body.sku
      let serialNum = req.body.serialNum

      let selectQuery = `SELECT json_agg(lO) AS "lookUpResults" FROM 
      (SELECT work_order_name AS "wONum",  
        (SELECT stock_keeping_unit FROM products_and_inventory.products WHERE product_id = 
          (SELECT product_id FROM products_and_inventory.product_revisions WHERE revision_id = 
            (SELECT product_revision_id FROM customers.prices WHERE job_type_id = wos.job_type_id AND contract_id = 
              (SELECT contract_id FROM sales.customer_orders WHERE customer_order_id = wos.customer_order_id)
            ORDER BY product_revision_id DESC LIMIT 1)
          ) 
        ) AS "SKU", serial_number AS "sN", 
        (SELECT purchase_order FROM sales.customer_orders WHERE customer_order_id = wos.customer_order_id) AS "rO" 
        FROM revenue_generation.work_orders wos
      ) lO`

      db.query(selectQuery, (err,data) => {
        if (err) {
          res.json({
            success: false,
            msg: "An error occurred while querying all the lookUp function's results - " + err,
          })
        } else {
          res.json({
            success: true,
            lookUpResults: data.rows[0].lookUpResults,
          })
        }
      })
    })
  }
}

module.exports = FloorToolRouter;
