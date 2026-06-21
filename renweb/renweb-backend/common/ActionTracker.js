const pgsql = require("pg").Pool;
const dotenv = require("dotenv").config({ path: __dirname + "/.env" });
const SqlString = require("sqlstring");

var historyDB = new pgsql({
  host: process.env.DBIP,
  port: process.env.DBPORT,
  user: process.env.DBUSER,
  password: process.env.DBPASS,
  database: process.env.HISTORYSCHEMA,
});

class ActionTracker {
  constructor() {
    historyDB = new pgsql({
      host: process.env.DBIP,
      port: process.env.DBPORT,
      user: process.env.DBUSER,
      password: process.env.DBPASS,
      database: process.env.HISTORYSCHEMA,
    });
  }

  trackAction(description, commandRun, affectedTable, employeeID, permissions) {
    console.log("Tracking action: " + description);
    var retVal = -1;
    console.log("Command run: " + commandRun);
    let historyQuery =
      "INSERT INTO public.historical_actions( " +
      "    employee_id, date_performed, action_description, action_sql, affected_table_name, user_permissions)" +
      "    VALUES (" +
      SqlString.escape(employeeID) +
      ", current_date, " +
      SqlString.escape(description) +
      ", '" +
      commandRun.replace(/'/g, "''") +
      "', " +
      SqlString.escape(affectedTable) +
      ", " +
      SqlString.escape(permissions.map((e) => e.name).join(" ")) +
      ") RETURNING action_id;";

    historyDB.query(historyQuery, (err, data) => {
      if (err) {
        console.log(
          "Error during tracker insert: " + err + "\n QUERY:\n" + historyQuery
        );
      } else if (data && data.rowCount > 0) {
        retVal = data.rows[0].action_id;
      }
      return retVal;
    });
  }

  async addHistoricalLostBidRow(row, winner, winningPrice){
    let query = "INSERT INTO customers.prices_history (winner, price, tat, status_id, currency_type_id, job_type_id, contract_id, action_id," +
    "is_calendar_days, product_revision_id, includes_holidays) VALUES(" +
    SqlString.escape(winner) +
    ", " +
    SqlString.escape(winningPrice) +
    ", " +
    SqlString.escape(row.tat ? row.tat : 21) +
    ",(SELECT status_id FROM customers.contract_status WHERE status_name=" +
    SqlString.escape(
      row.statusType ? row.statusType.name : ""
    ) +
    "), (SELECT currency_type_id FROM purchasing.currency_type WHERE currency_name=" +
    SqlString.escape(row.currencyType.name) +
    "), (SELECT job_type_id FROM customers.job_types WHERE job_type=" +
    SqlString.escape(row.jobType.name) +
    "), " +
    SqlString.escape(row.contract.id) +
    ", (SELECT action_id FROM public.historical_actions WHERE action_sql ILIKE '%WHERE pricing_id = "+SqlString.escape(row.id)+"%' AND action_description = 'Set Bid Row to Lost' ORDER BY action_id DESC LIMIT 1), TRUE, " +
    SqlString.escape(row.productRevision.revID) +
    ", TRUE) ON CONFLICT DO NOTHING;"

    historyDB.query(query, (err) => {
      if (err){
        console.log("An error occurred while inserting lost bid row historical record: " + err)
      }
    })

  }

  async addHistoricalLostBidIfNotExists(bid, winner, winningPrice, row){
    let query = `INSERT INTO customers.bid_and_contract_history (contract_id, action_id, default_turn_around_time, is_calendar_days, includes_holidays, primary_contact_id, warranty_period, ship_method_id,
      customer_id, customer_tax_id, contract_name, job_type_id, price, currency_type_id, status_id, default_location_id, expiry_date, winner) 
      VALUES (
        `+SqlString.escape(bid.id)+`, 
        (SELECT action_id FROM public.historical_actions WHERE action_sql ILIKE '%WHERE pricing_id = `+SqlString.escape(row.id)+`%' AND action_description = 'Set Bid Row to Lost' ORDER BY action_id DESC LIMIT 1), 
        `+(bid.TAT?SqlString.escape(bid.TAT):`NULL`)+`, `+(bid.TATtype?SqlString.escape(bid.TATtype):`NULL`)+`, `+(bid.TATextends?SqlString.escape(bid.TATextends):`NULL`)+`, 
        (SELECT employee_id FROM organization.employees WHERE UPPER(CONCAT(first_name, ' ', last_name)) = UPPER('`+bid.contact.name+`') LIMIT 1), 
        `+(bid.warranty?SqlString.escape(bid.warranty):`NULL`)+`, `+(bid.shipmethod?SqlString.escape(bid.shipmethod.id):`NULL`)+`, 
        `+(bid.customer?SqlString.escape(bid.customer.id):`NULL`)+`, `+(bid.tax?SqlString.escape(bid.tax.id):`NULL`)+`, `+SqlString.escape(bid.name)+`, 
        `+(bid.jobType?SqlString.escape(bid.jobType.id):`NULL`)+`, `+SqlString.escape(winningPrice)+`, `+(bid.currencyType?SqlString.escape(bid.currencyType.id):`NULL`)+`, 
        `+(bid.status?SqlString.escape(bid.status.id):`NULL`)+`, `+(bid.default_location_id?SqlString.escape(bid.default_location_id):`NULL`)+`, 
        `+(bid.expiry_date?SqlString.escape(bid.expiry_date):`NULL`)+`, `+SqlString.escape(winner)+`
      ) ON CONFLICT ON CONSTRAINT bid_and_contract_history_pk DO NOTHING;`

      query = query + `INSERT INTO customers.prices_history (winner, price, tat, status_id, currency_type_id, job_type_id, contract_id, action_id,` +
      `is_calendar_days, product_revision_id, includes_holidays) VALUES(` +
      SqlString.escape(winner) +
      `, ` +
      SqlString.escape(winningPrice) +
      `, ` +
      SqlString.escape(row.tat ? row.tat : 21) +
      `,(SELECT status_id FROM customers.contract_status WHERE status_name=` +
      SqlString.escape(
        row.statusType ? row.statusType.name : ``
      ) +
      `), (SELECT currency_type_id FROM purchasing.currency_type WHERE currency_name=` +
      SqlString.escape(row.currencyType.name) +
      `), (SELECT job_type_id FROM customers.job_types WHERE job_type=` +
      SqlString.escape(row.jobType.name) +
      `), ` +
      SqlString.escape(row.contract.id) +
      `, (SELECT action_id FROM public.historical_actions WHERE action_sql ILIKE '%WHERE pricing_id = `+SqlString.escape(row.id)+`%' AND action_description = 'Set Bid Row to Lost' ORDER BY action_id DESC LIMIT 1), TRUE, ` +
      SqlString.escape(row.productRevision.revID) +
      ", TRUE) ON CONFLICT DO NOTHING;"

    historyDB.query(query, (err) => {
      if (err){
        console.log("An error occurred while inserting lost bid historical record: " + err)
      }
    })

  }

  async insertPlatformHistoricalRecord(platform) {
    historyDB.query(
      "INSERT INTO products_and_inventory.platforms (platform_id, platform_description) values (" +
        SqlString.escape(platform.id) +
        "," +
        SqlString.escape(platform.description) +
        ")",
      (err) => {
        if (err) {
          console.log(
            "An error occurred while inserting platform historical record: " +
              err
          );
        }
      }
    );
  }

  async insertProductRevisionHistoricalRecord(revision) {
    historyDB.query(
      " INSERT INTO products_and_inventory.product_revisions(revision_id, product_id, hardware_revision, software_revision)" +
        " VALUES (" +
        SqlString.escape(revision.id) +
        ", " +
        SqlString.escape(revision.product_id) +
        ", " +
        SqlString.escape(revision.hardware_revision) +
        ", " +
        SqlString.escape(revision.software_revision) +
        ");",
      (err) => {
        if (err) {
          console.log(
            "An error occured while inserting revision historical record" + err
          );
        }
      }
    );
  }

  async insertProductHistoricalRecord(product, actionID) {
    historyDB.query(
      "INSERT INTO products_and_inventory.products(product_id, action_id, description, upc_code, image, stock_keeping_unit, lne_of_business_id, product_type_id, platform_id, height, weight, length, width)" +
        " VALUES (" +
        SqlString.escape(product.id) +
        ", " +
        SqlString.escape(actionID) +
        ", " +
        SqlString.escape(product.description) +
        ", " +
        SqlString.escape(product.upc) +
        ", null" +
        ", " +
        SqlString.escape(product.sku) +
        ", " +
        SqlString.escape(product.lob.id) +
        ", " +
        SqlString.escape(product.type.id) +
        ", " +
        SqlString.escape(product.platform.id) +
        ", " +
        SqlString.escape(product.height) +
        ", " +
        SqlString.escape(product.weight) +
        ", " +
        SqlString.escape(product.length) +
        ", " +
        SqlString.escape(product.width) +
        ");",
      (err) => {
        if (err) {
          console.log(
            "An error occured while inserting product historical record: " + err
          );
        }
      }
    );
  }

  async insertDepartmentsHistoricalRecord() {} // usage not implemented

  async insertEmployeesHistoricalRecord(user, actionID) {
    historyDB.query(
      "INSERT INTO organization.employees( " +
        "employee_id, position_id, first_name, last_name, department_id, work_email, location_id, action_id) " +
        "VALUES ( " +
        SqlString.escape(user.employee_id) +
        ", " +
        SqlString.escape(user.position.id) +
        ", " +
        SqlString.escape(user.first_name) +
        ", " +
        SqlString.escape(user.last_name) +
        ", " +
        SqlString.escape(user.department.id) +
        ", " +
        SqlString.escape(user.email) +
        ", " +
        SqlString.escape(user.location.id) +
        ", " +
        SqlString.escape(actionID) +
        ")",
      (err) => {
        if (err) {
          console.log(
            "An error occured while inserting employee historical record" + err
          );
        }
      }
    );
  }
  async insertPositionHistoricalRecord() {} // usage not implemented

  async insertHistoricalBidQuery(query) {
    // specifically for historical bid sheet upload
    historyDB.query(query, (err, data) => {
      if (err) {
        return { success: false, error: err };
      } else {
        return { success: true, contractID: data.rows[0].contract_id };
      }
    });
  }

  async InsertUpdateRenHouse(query) {
    historyDB.query(query, (err, data) => {
      if (err) {
        return { success: false, error: err };
      } else {
        return { success: true };
      }
    });
  }
}
module.exports = ActionTracker;
