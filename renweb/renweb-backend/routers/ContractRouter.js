const e = require("express");
const deasync = require("deasync");
const Atrack = require("../common/ActionTracker");
const ActionTracker = new Atrack();
const SqlString = require("sqlstring");
const url = require("url");
const fs = require("fs");
const formidable = require("formidable");
const postgres = require("postgres");
const { LargeObjectManager } = require("postgres-large-object");
const { createWriteStream, createReadStream } = require("fs");
const { resourceLimits } = require("worker_threads");

class ContractRouter {
  constructor(app, db) {
    this.getRoutes(app, db);
    this.getJobs(app, db);
    this.getContracts(app, db);
    this.getContractsWithoutPrices(app, db);
    this.addJob(app, db);
    this.savePrice(app, db);
    this.getCustomers(app, db);
    this.getCustomerNames(app, db);
    this.getPrices(app, db);
    this.getShipMethods(app, db);
    this.getCurrencies(app, db);
    this.saveContract(app, db);
    this.deletePrice(app, db);
    this.deleteJob(app, db);
    this.deleteContract(app, db);
    this.contractCompleted(app, db);
    this.getCustomersAndMSA(app, db);
    this.submitNewMSA(app, db);
    this.removeMSAFromCustomer(app, db);
    this.uploadFile(app, db);
    this.getFile(app, db);
    this.getBillingAddresses(app,db);
    this.getShippingAddresses(app,db);
    this.saveNewAddress(app,db);
    this.saveAddressUpdate(app,db);
    this.saveCustomerDetails(app,db);
    this.getCustomerTypes(app,db);
    this.disableCustomer(app,db);
  }

  disableCustomer(app,db){
    app.post("/disableCustomer", (req, res) => {
      if (req.session.userID) {
        db.query(
          "SELECT *, (SELECT json_agg(p) FROM (SELECT web_permission_id as id, permission_name as name FROM web_backend.user_permissions JOIN web_backend.web_permissions ON web_permission_id = permission_id WHERE web_user_id = id) p) as permissions FROM web_backend.web_users WHERE id = '" +
            req.session.userID +
            "' LIMIT 1",
          (err, data) => {
            if (data && data.rowCount === 1) {
              if (
                data.rows[0].permissions.some((p) => p.name === "admin") ||
                data.rows[0].permissions.some(
                  (p) => p.name === "Order-Entry"
                ) ||
                data.rows[0].permissions.some(
                  (p) => p.name === "Senior-Manager"
                )
              ) {

                let customerID = req.body.customerID;

                let query = `UPDATE customers.customers SET customer_status_id = (SELECT customer_status_id FROM customers.customer_statuses 
                  WHERE customer_status = 'Inactive') WHERE customer_id = ` + SqlString.escape(customerID);
                
                db.query(query, (err1, data1) => {
                  if (err1){
                    res.json({
                      success: false,
                      msg: "An error occurred while disabling the selected customer - " + err1,
                    })
                  } else {

                    let ActionTracker = new Atrack();
    
                    let actionID = ActionTracker.trackAction(
                      "Disabled selected customer",
                      query,
                      "customers.customers",
                      req.session.employeeID,
                      req.session.permissions
                    );

                    res.json({
                      success: true,
                    })
                  }
                })

              }
            } else {
              res.json({
                success: false,
                msg: "You do not have permission to do this.",
              });
            }
          }
        )
      } else {
        res.json({
          success: false,
          msg: "You do not have permission to do this.",
        });
      }
    })
  }

  getCustomerTypes(app,db){
    app.get("/getCustomerTypes", (req,res) => {
      let query = `SELECT json_agg(cus) AS "customerTypes" FROM 
      (SELECT customer_type_id AS id, customer_type AS name
      FROM customers.customer_types cus) cus`
      db.query(query, (err, data) => {
        if (err) {
          console.log(err);
          res.json({
            success: false,
            msg: "An error occured while querying customer types.",
          });
        } else if (data.rowCount > 0) {
          res.json({
            success: true,
            customerTypes: data.rows[0].customerTypes,
          })
        } else {
          res.json({
            success: false,
            msg: "No customers found.",
          });
        }
      });
    })
  }

  saveCustomerDetails(app,db){
    app.post("/saveCustomerDetails", (req,res) => {
      if (req.session.userID) {
        db.query(
          "SELECT *, (SELECT json_agg(p) FROM (SELECT web_permission_id as id, permission_name as name FROM web_backend.user_permissions JOIN web_backend.web_permissions ON web_permission_id = permission_id WHERE web_user_id = id) p) as permissions FROM web_backend.web_users WHERE id = '" +
            req.session.userID +
            "' LIMIT 1",
          (err, data) => {
            if (data && data.rowCount === 1) {
              if (
                data.rows[0].permissions.some((p) => p.name === "admin") ||
                data.rows[0].permissions.some(
                  (p) => p.name === "Order-Entry"
                ) ||
                data.rows[0].permissions.some(
                  (p) => p.name === "Senior-Manager"
                )
              ) {

                let id = -1;
                if (!isNaN(req.body.id)) {
                  id = req.body.id;
                }

                let name = "";
                if (req.body.name) {
                  name = req.body.name;
                }

                let prefix = "";
                if (req.body.prefix) {
                  prefix = req.body.prefix;
                }

                let taxNumber = "";
                if (req.body.taxNumber) {
                  taxNumber = req.body.taxNumber;
                }

                let customerTypeName = "";
                if (req.body.customerTypeName) {
                  customerTypeName = req.body.customerTypeName;
                }

                let billingAddresses = [];
                if (req.body.billingAddresses) {
                  billingAddresses = req.body.billingAddresses;
                }

                let shippingAddresses = [];
                if (req.body.shippingAddresses) {
                  shippingAddresses = req.body.shippingAddresses;
                }

                let query = ``

                if (id === -1){//New customer addition
                  query = `INSERT INTO customers.customers (customer_name, customer_type_id, customer_order_prefix) 
                  VALUES (
                    `+SqlString.escape(name)+`, 
                    (SELECT customer_type_id FROM customers.customer_types WHERE customer_type = `+SqlString.escape(customerTypeName)+`),
                    `+(prefix===""?`NULL`:SqlString.escape(prefix))+`
                  ) RETURNING customer_id AS id;`
                } else {//Existing customer update
                  query = query + `UPDATE customers.customers SET customer_name = `+SqlString.escape(name)+`, 
                  customer_type_id = (SELECT customer_type_id FROM customers.customer_types WHERE customer_type = `+SqlString.escape(customerTypeName)+`), 
                  customer_prefix = `+(prefix===""?`NULL`:SqlString.escape(prefix))+` 
                  WHERE customer_id = `+SqlString.escape(id) + ` RETURNING customer_id AS id;`
                }

                db.query(query, (err1,data1) => {
                  if(err1){
                    res.json({
                      success: false,
                      msg: "An error occurred while "+(id === -1?"inserting the new":"updating the selected")+" customer - " + err1,
                    })
                  } else {
                    let ActionTracker = new Atrack();
    
                    let actionID = ActionTracker.trackAction(
                      id === -1?"Inserted new customer":"Updated selected customer",
                      query,
                      "customers.customers",
                      req.session.employeeID,
                      req.session.permissions
                    );

                    id = data1.rows[0].id

                    let addressQuery = ``

                    billingAddresses.forEach(address => {
                      addressQuery + addressQuery + `UPDATE organization.addresses SET entity_id = ` + SqlString.escape(id) + ` WHERE address_id = ` + SqlString.escape(address.id) + `; `
                    });

                    shippingAddresses.forEach(address => {
                      addressQuery + addressQuery + `UPDATE organization.addresses SET entity_id = ` + SqlString.escape(id) + ` WHERE address_id = ` + SqlString.escape(address.id) + `; `
                    });

                    db.query(addressQuery, (err2, data2) => {
                      if (err2){
                        res.json({
                          success: false,
                          msg: "An error occurred while updating the shipping / billing address - " + err2,
                        })
                      } else {
        
                        actionID = ActionTracker.trackAction(
                          "Updated entity_id to selected customer_id",
                          addressQuery,
                          "organization.addresses",
                          req.session.employeeID,
                          req.session.permissions
                        );

                        res.json({
                          success: true,
                        })
                      }
                    })
                  }
                })
              } else {
                res.json({
                  success: false,
                  msg: "You do not have permission to do this.",
                });
              }
            } else {
              res.json({
                success: false,
                msg: "You do not have permission to do this.",
              });
            }
          }
        )
      }
    })
  }

  saveAddressUpdate(app,db){
    app.post("/saveAddressUpdate",(req,res) => {
      if (req.session.userID) {
        db.query(
          "SELECT *, (SELECT json_agg(p) FROM (SELECT web_permission_id as id, permission_name as name FROM web_backend.user_permissions JOIN web_backend.web_permissions ON web_permission_id = permission_id WHERE web_user_id = id) p) as permissions FROM web_backend.web_users WHERE id = '" +
            req.session.userID +
            "' LIMIT 1",
          (err, data) => {
            if (data && data.rowCount === 1) {
              if (
                data.rows[0].permissions.some((p) => p.name === "admin") ||
                data.rows[0].permissions.some(
                  (p) => p.name === "Order-Entry"
                ) ||
                data.rows[0].permissions.some(
                  (p) => p.name === "Senior-Manager"
                )
              ) {
                let suite = req.body.suite
                let street1 = req.body.street1
                let street2 = req.body.street2
                let city = req.body.city
                let stateProvince = req.body.stateProvince
                let country = req.body.country
                let postalCode = req.body.postalCode
                let firstName = req.body.firstName
                let lastName = req.body.lastName
                let phoneNumber = req.body.phoneNumber
                let emailAddress = req.body.emailAddress
                let addressID = req.body.addressID

                let updateQuery = `UPDATE organization.addresses SET `+((suite===""||!suite)?"":("suite = " +SqlString.escape(suite) + ", "))+`street_1 = `+SqlString.escape(street1)+`, 
                `+((street2===""||!street2)?"":("street_2 = " + SqlString.escape(street2) + ", "))+`city = `+SqlString.escape(city)+`, state_province = `+SqlString.escape(stateProvince)+`, 
                country = `+SqlString.escape(country)+`, postal_code = `+SqlString.escape(postalCode)
                ((firstName===""||!firstName)?"":(", first_name = "+SqlString.escape(firstName)))+((lastName===""||!lastName)?"":(", last_name = "+SqlString.escape(lastName)))+
                ((phoneNumber===""||!phoneNumber)?"":(", phone_number = "+SqlString.escape(phoneNumber)))+((emailAddress===""||!emailAddress)?"":(", email_address = " + SqlString.escape(emailAddress)))+
                ` WHERE addressID = ` + SqlString.escape(addressID)

                db.query(updateQuery, (err1,data1) => {
                  if(err1){
                    res.json({
                      success: false,
                      msg: "An error occurred while updating the selected address - " + err1,
                    })
                  } else {
                    let ActionTracker = new Atrack();
    
                    let actionID = ActionTracker.trackAction(
                      "Updated selected address",
                      updateQuery,
                      "organization.addresses",
                      req.session.employeeID,
                      req.session.permissions
                    );
                    res.json({
                      success: true,
                    })
                  }
                })
              } else {
                res.json({
                  success: false,
                  msg: "You do not have permission to do this.",
                });
              }
            } else {
              res.json({
                success: false,
                msg: "You do not have permission to do this.",
              });
            }
          }
        )
      }
    })
  }

  saveNewAddress(app,db){
    app.post("/saveNewAddress",(req,res) => {
      if (req.session.userID) {
        db.query(
          "SELECT *, (SELECT json_agg(p) FROM (SELECT web_permission_id as id, permission_name as name FROM web_backend.user_permissions JOIN web_backend.web_permissions ON web_permission_id = permission_id WHERE web_user_id = id) p) as permissions FROM web_backend.web_users WHERE id = '" +
            req.session.userID +
            "' LIMIT 1",
          (err, data) => {
            if (data && data.rowCount === 1) {
              if (
                data.rows[0].permissions.some((p) => p.name === "admin") ||
                data.rows[0].permissions.some(
                  (p) => p.name === "Order-Entry"
                ) ||
                data.rows[0].permissions.some(
                  (p) => p.name === "Senior-Manager"
                )
              ) {
                let suite = req.body.suite
                let street1 = req.body.street1
                let street2 = req.body.street2
                let city = req.body.city
                let stateProvince = req.body.stateProvince
                let country = req.body.country
                let postalCode = req.body.postalCode
                let firstName = req.body.firstName
                let lastName = req.body.lastName
                let phoneNumber = req.body.phoneNumber
                let emailAddress = req.body.emailAddress
                let addressType = req.body.addressType

                let insertQuery = `INSERT INTO organization.addresses (`+((suite===""||!suite)?"":"suite, ")+`street_1, `+((street2===""||!street2)?"":"street_2, ")+`city, state_province, address_type_id, country, postal_code`+
                ((firstName===""||!firstName)?"":", first_name")+((lastName===""||!lastName)?"":", last_name")+((phoneNumber===""||!phoneNumber)?"":", phone_number")+((emailAddress===""||!emailAddress)?"":", email_address")+
                `, address_status_id) VALUES (`+
                ((suite===""||!suite)?"":(SqlString.escape(suite)+", "))+SqlString.escape(street1)+`, `+((street2===""||!street2)?"":(SqlString.escape(street2)+", "))+SqlString.escape(city)+`, 
                `+SqlString.escape(stateProvince)+`, (SELECT address_type_id FROM organization.addresses WHERE address_type_string = `+SqlString.escape(addressType)+`), 
                `+SqlString.escape(country)+`, `+SqlString.escape(postalCode)+((firstName===""||!firstName)?"":(", "+SqlString.escape(firstName)))+((lastName===""||!lastName)?"":(", "+SqlString.escape(lastName)))+
                ((phoneNumber===""||!phoneNumber)?"":(", "+SqlString.escape(phoneNumber)))+((emailAddress===""||!emailAddress)?"":(", "+SqlString.escape(emailAddress)))+
                `, 1)`

                db.query(insertQuery, (err1,data1) => {
                  if(err1){
                    res.json({
                      success: false,
                      msg: "An error occurred while inserting the new address - " + err1,
                    })
                  } else {
                    let ActionTracker = new Atrack();
    
                    let actionID = ActionTracker.trackAction(
                      "Inserted new address",
                      insertQuery,
                      "organization.addresses",
                      req.session.employeeID,
                      req.session.permissions
                    );
                    res.json({
                      success: true,
                    })
                  }
                })
              } else {
                res.json({
                  success: false,
                  msg: "You do not have permission to do this.",
                });
              }
            } else {
              res.json({
                success: false,
                msg: "You do not have permission to do this.",
              });
            }
          }
        )
      }
    })
  }

  getShippingAddresses(app,db){
    app.post("/getShippingAddresses", (req,res) => {
      let pageIndex = 0;
      if (!isNaN(req.body.pageIndex)) {
        pageIndex = req.body.pageIndex;
      }
      let pageSize = 10;
      if (!isNaN(req.body.pageSize)) {
        pageSize = req.body.pageSize;
      }
      let street1ZipFilter = "";
      if (!isNaN(req.body.street1ZipFilter)) {
        street1ZipFilter = req.body.street1ZipFilter;
      }

      let selectQuery = `SELECT json_agg(bAs) AS "shippingAddresses", 
      (SELECT COUNT(*) FROM organization.addresses WHERE address_status_id = 1 AND address_type_id = (SELECT address_type_id FROM organization.address_type WHERE address_type_string = 'Shipping')) AS total 
      FROM (SELECT suite AS suite, street_1 AS street1, street_2 AS street2, city AS city, state_province AS "stateProvince", country AS country, postal_code AS "postalCode", 
      receiver_first_name AS "firstName", receiver_last_name AS "lastName", receiver_phone_number AS "phoneNumber", receiver_email_address AS "emailAddress", 
      CONCAT(suite, ' ', street_1, ' ', street_2, ' ', city, ' ', state_province, ' ', country, ' ', postal_code) AS "fullAddress" FROM organization.addresses 
      WHERE address_status_id = 1 AND address_type_id = (SELECT address_type_id FROM organization.address_type WHERE address_type_string = 'Shipping') AND CONCAT(street_1, '@', postal_code) ILIKE '%`+street1ZipFilter+`%'`+
      `ORDER BY suite, city limit ` + pageSize + ` offset ` + pageSize * pageIndex +`) bAs`

      console.log(selectQuery)

      db.query(selectQuery, (err,data) => {
        if (err){
          res.json({
            success: false,
            msg: "An error occurred while querying all shipping addresses - " + err,
          })
        } else {
          res.json({
            success: true,
            shippingAddresses: data.rows[0].shippingAddresses,
            total: data.rows[0].total,
          })
        }
      })
    })
  }

  getBillingAddresses(app,db){
    app.post("/getBillingAddresses", (req,res) => {
      let pageIndex = 0;
      if (!isNaN(req.body.pageIndex)) {
        pageIndex = req.body.pageIndex;
      }
      let pageSize = 10;
      if (!isNaN(req.body.pageSize)) {
        pageSize = req.body.pageSize;
      }
      let street1ZipFilter = "";
      if (!isNaN(req.body.street1ZipFilter)) {
        street1ZipFilter = req.body.street1ZipFilter;
      }

      let selectQuery = `SELECT json_agg(bAs) AS "billingAddresses", 
      (SELECT COUNT(*) FROM organization.addresses WHERE address_status_id = 1 AND address_type_id = (SELECT address_type_id FROM organization.address_type WHERE address_type_string = 'Billing')) AS total 
      FROM (SELECT suite AS suite, street_1 AS street1, street_2 AS street2, city AS city, state_province AS "stateProvince", country AS country, postal_code AS "postalCode", 
      receiver_first_name AS "firstName", receiver_last_name AS "lastName", receiver_phone_number AS "phoneNumber", receiver_email_address AS "emailAddress", 
      CONCAT(suite, ' ', street_1, ' ', street_2, ' ', city, ' ', state_province, ' ', country, ' ', postal_code) AS "fullAddress" FROM organization.addresses 
      WHERE address_status_id = 1 AND address_type_id = (SELECT address_type_id FROM organization.address_type WHERE address_type_string = 'Billing') AND CONCAT(street_1, '@', postal_code) ILIKE '%`+street1ZipFilter+`%'`+
      `ORDER BY suite, city limit ` + pageSize + ` offset ` + pageSize * pageIndex +`) bAs`

      db.query(selectQuery, (err,data) => {
        if (err){
          res.json({
            success: false,
            msg: "An error occurred while querying all billing addresses - " + err,
          })
        } else {
          res.json({
            success: true,
            billingAddresses: data.rows[0].billingAddresses,
            total: data.rows[0].total,
          })
        }
      })
    })
  }

  getFile(app, db) {
    app.post("/getFile", (req, res) => {
      const sql = postgres(
        "postgres://"+process.env.DBUSER+":"+process.env.DBPASS+"@"+process.env.DBIP+"/"+process.env.SCHEMA
      );
      sql
        .begin((tx) => {
          const man = new LargeObjectManager(tx);
          const oid = req.body.OID;
          const bufferSize = 16384;

          return man
            .openAndReadableStreamAsync(oid, bufferSize)
            .then(([size, stream]) => {
              console.log(
                "Streaming a large object with a total size of",
                size
              );

              // Store it as an image
              const fileStream = createWriteStream(
                "../renweb/src/components/MSA_" + oid.toString() + ".PDF"
              );
              stream.pipe(fileStream);

              return new Promise((resolve, reject) => {
                stream.on("end", resolve);
                stream.on("error", reject);
              });
            });
        })
        .then(() => {
          console.log("Done!");
          res.end();
        })
        .catch((error) => {
          console.log("Something went horribly wrong!", error);
        });
    });
  }

  uploadFile(app, db) {
    app.post("/uploadFile", (req, res) => {
      var path = url.parse(req.url, true);
      if (path.pathname.endsWith("uploadFile")) {
        var form = new formidable.IncomingForm();

        form.parse(req, function (err, fields, files) {
          for (var file in files) {
            if (!files.hasOwnProperty(file)) continue;
            const sql = postgres(
              "postgres://"+process.env.DBUSER+":"+process.env.DBPASS+"@"+process.env.DBIP+"/"+process.env.SCHEMA
            );
            sql
              .begin((tx) => {
                const man = new LargeObjectManager(tx);
                const bufferSize = 16384;

                return man
                  .createAndWritableStreamAsync(bufferSize)
                  .then(([oid, stream]) => {
                    console.log("Creating a large object with the oid", oid);

                    const fileStream = createReadStream(files[file].path);
                    fileStream.pipe(stream);

                    db.query(
                      "INSERT INTO customers.msa VALUES (" +
                        fields.id +
                        ", " +
                        oid +
                        ")",
                      (err, data) => {
                        if (err) {
                          console.log(err);
                        } else {
                          ActionTracker.trackAction(
                            "Added MSA to for a single customer",
                            "INSERT INTO customers.msa VALUES (" +
                              fields.id +
                              ", " +
                              oid +
                              ")",
                            "customers.msa",
                            req.session.employeeID,
                            req.session.permissions
                          );
                        }
                      }
                    );
                    return new Promise((resolve, reject) => {
                      stream.on("finish", resolve);
                      stream.on("error", reject);
                    });
                  });
              })
              .then(() => {
                console.log("Done!");
              })
              .catch((error) => {
                console.log("Something went horribly wrong!", error);
              });
          }
        });
      }
    });
  }

  getCustomersAndMSA(app, db) {
    app.post("/getCustomersAndMSA", (req, res) => {

      let customerNameFilter = "";
      if (req.body.customerNameFilter) {
        customerNameFilter = req.body.customerNameFilter;
      }

      let query = `SELECT customer_id as id, customer_name as name, customer_order_prefix as prefix, 

      (SELECT row_to_json(cont) AS "SLA" FROM (SELECT COUNT(*) AS total FROM customers.bids_and_contracts WHERE customer_id = cus.customer_id AND status_id = 9) cont), 

      (SELECT row_to_json(pC) FROM (SELECT customer_employee_id AS id, first_name, last_name, title AS title, phone AS phone, email AS email, ap_technician_id, 
      (SELECT row_to_json(add) FROM (SELECT address_id AS id, CONCAT(street_1, '@', postal_code) AS name FROM organization.addresses WHERE address_id = cuemp.address_id) add) AS address, 
      (SELECT row_to_json(con) FROM (SELECT contract_id AS id, contract_name AS name FROM customers.bids_and_contracts WHERE contract_id = cuemp.contract_id) con) AS contract 
      FROM customers.customer_employees cuemp WHERE customer_id = cus.customer_id LIMIT 1) pC) AS "primaryContact", 

      (SELECT json_agg(bAs) FROM (SELECT address_id AS id, CONCAT(street_1, '@', postal_code) AS name FROM organization.addresses WHERE entity_id = cus.customer_id 
      AND address_type_id = (SELECT address_type_id FROM organization.address_type WHERE address_type_string = 'Billing') ) bAs) AS "billingAddresses",

      (SELECT json_agg(bAs) FROM (SELECT address_id AS id, CONCAT(street_1, '@', postal_code) AS name FROM organization.addresses WHERE entity_id = cus.customer_id 
      AND address_type_id = (SELECT address_type_id FROM organization.address_type WHERE address_type_string = 'Shipping') ) bAs) AS "shippingAddresses",

      (SELECT row_to_json(ctax) AS "tax" FROM (SELECT tax_number AS number, tax_id AS id FROM customers.customer_tax_id 
      WHERE customer_id = cus.customer_id) ctax), 
      (SELECT row_to_json(ctype) FROM (SELECT customer_type_id AS id, customer_type AS name FROM customers.customer_types WHERE customer_type_id = cus.customer_type_id) ctype) as type,
      (SELECT json_agg(MSAs) FROM (SELECT msa_file FROM customers.msa WHERE customer_id=cus.customer_id) MSAs) as msas 
      FROM customers.customers cus WHERE customer_name ILIKE '%`+customerNameFilter+`%' 
      AND customer_status_id = (SELECT customer_status_id FROM customers.customer_statuses WHERE customer_status = 'Active') 
      ORDER BY customer_name ASC`

      db.query(
        query,
        (err, data) => {
          if (err) {
            res.json({
              success: false,
              msg:
                "An error occurred while loading the customers and their MSA details." + err,
            });
          } else {
            res.json({
              success: true,
              customermsas: data.rows,
            });
          }
        }
      );
    });
  }

  removeMSAFromCustomer(app, db) {
    app.post("/removeMSAFromCustomer", (req, res) => {
      let oid = req.body.oid;
      let customerID = req.body.customerID;

      let deleteQuery =
        "DELETE FROM customers.msa WHERE customer_id = " +
        SqlString.escape(customerID) +
        " AND msa_file=" +
        oid.toString() +
        "; SELECT lo_unlink(" +
        oid.toString() +
        ")";

      db.query(deleteQuery, (err, data) => {
        if (err) {
          res.json({
            success: false,
            msg: err,
          });
        } else {
          fs.unlink(
            "../renweb/src/components/MSA_" + oid.toString() + ".PDF",
            function (err1) {
              if (err1) {
                res.json({
                  success: false,
                  msg: err1,
                });
              } else {
              }
            }
          );
          ActionTracker.trackAction(
            "Deleted MSA",
            deleteQuery,
            "customers.msa",
            req.session.employeeID,
            req.session.permissions
          );
          res.json({
            success: true,
          });
        }
      });
    });
  }

  submitNewMSA(app, db) {
    app.post("/submitNewMSA", (req, res) => {
      let dataPath = req.body.fileData;
      let customerID = req.body.customerID;

      let insertQuery =
        "INSERT INTO customers.msa VALUES (" +
        SqlString.escape(customerID) +
        ", " +
        SqlString.escape(dataPath) +
        ")";
      console.log(insertQuery);
      db.query(insertQuery, (err, data) => {
        console.log(err);
        if (err) {
          res.json({
            success: false,
            msg: err,
          });
        } else {
          ActionTracker.trackAction(
            "Inserted MSA",
            "INSERT INTO customers.msa VALUES (" +
              SqlString.escape(customerID) +
              ", " +
              SqlString.escape(dataPath) +
              ")",
            "customers.msa",
            req.session.employeeID,
            req.session.permissions
          );
          res.json({
            success: true,
          });
        }
      });
    });
  }

  contractCompleted(app, db) {
    app.post("/contractCompleted", (req, res) => {
      if (req.session.userID) {
        db.query(
          "SELECT *, (SELECT json_agg(p) FROM (SELECT web_permission_id as id, permission_name as name FROM web_backend.user_permissions JOIN web_backend.web_permissions ON web_permission_id = permission_id WHERE web_user_id = id) p) as permissions FROM web_backend.web_users WHERE id = '" +
            req.session.userID +
            "' LIMIT 1",
          (err, data) => {
            if (data && data.rowCount === 1) {
              if (
                data.rows[0].permissions.some((p) => p.name === "admin") ||
                data.rows[0].permissions.some(
                  (p) => p.name === "Order-Entry"
                ) ||
                data.rows[0].permissions.some(
                  (p) => p.name === "Senior-Manager"
                )
              ) {
                let contractID = req.body.contractID;

                db.query(
                  "UPDATE customers.bids_and_contracts SET status_id=10 WHERE contract_id=" +
                    SqlString.escape(contractID),
                  (err1, data1) => {
                    if (err1) {
                      res.json({
                        success: false,
                        msg:
                          "An error occured while setting the contract as complete.",
                      });
                    } else {
                      ActionTracker.trackAction(
                        "Set Contract As Complete",
                        "UPDATE customers.bids_and_contracts SET status_id=10 WHERE contract_id=" +
                          SqlString.escape(contractID),
                        "customers.bids_and_contracts",
                        req.session.employeeID,
                        req.session.permissions
                      );
                      db.query(
                        "UPDATE customers.prices SET status_id=10 WHERE contract_id=" +
                          SqlString.escape(contractID),
                        (err2, data2) => {
                          if (err2) {
                            res.json({
                              success: false,
                              msg:
                                "An error occured while setting the prices associated with the completed contract as completed.",
                            });
                          } else {
                            ActionTracker.trackAction(
                              "Set Contract Prices As Complete",
                              "UPDATE customers.prices SET status_id=10 WHERE contract_id=" +
                                SqlString.escape(contractID),
                              "customers.prices",
                              req.session.employeeID,
                              req.session.permissions
                            );
                            res.json({
                              success: true,
                            });
                          }
                        }
                      );
                    }
                  }
                );
              } else {
                res.json({
                  success: false,
                  msg: "Unauthorized action",
                });
                return false;
              }
            } else if (err) {
              console.log(
                "An error occured while querying the users:\n\n" + err
              );
              res.json({
                success: false,
                msg: "An error occured while querying the users.",
              });
            } else {
              res.json({
                success: false,
              });
              return false;
            }
          }
        );
      } else {
        res.json({
          success: false,
        });
        return false;
      }
    });
  }

  getRoutes(app, db) {
    app.get("/getRoutes", (req, res) => {
      db.query(
        "SELECT route_id as id, route_name as name, routing_reference as reference FROM revenue_generation.unit_action_route_names",
        (err, data) => {
          if (err) {
            console.log(err);
            res.json({
              success: false,
              msg: "An error occured while querying action route names.",
            });
          } else if (data.rowCount > 0) {
            let Routes = [];
            data.rows.forEach((row) => {
              Routes.push({
                id: row.id,
                name: row.name,
                reference: row.reference,
              });
            });
            res.json({ success: true, routes: Routes });
          } else {
            res.json({
              success: false,
              msg: "No route names found.",
            });
          }
        }
      );
    });
  }
  getCurrencies(app, db) {
    app.get("/getCurrencies", (req, res) => {
      db.query("SELECT * FROM purchasing.currency_type", (err, data) => {
        if (err) {
          console.log(err);
          res.json({
            success: false,
            msg: "An error occured while querying Currencies.",
          });
        } else if (data.rowCount > 0) {
          let Currencies = [];
          data.rows.forEach((row) => {
            Currencies.push({
              name: row.currency_name,
              id: row.currency_type_id,
            });
          });

          res.json({ success: true, currencies: Currencies });
        } else {
          res.json({
            success: false,
            msg: "No currencies found.",
          });
        }
      });
    });
  }
  getPrices(app, db) {
    app.post("/getPrices", (req, res) => {
      let pageIndex = 0;
      if (!isNaN(req.body.pageIndex)) {
        pageIndex = req.body.pageIndex;
      }
      let pageSize = 10;
      if (!isNaN(req.body.pageSize)) {
        pageSize = req.body.pageSize;
      }
      let SKUFilter = "";
      if (req.body.SKUFilter) {
        SKUFilter = req.body.SKUFilter;
      }

      let contractFilter = "";
      if (req.body.contractFilter) {
        contractFilter = req.body.contractFilter;
      }

      let selectQuery =
        " SELECT json_agg(p) as prices, (SELECT COUNT(*) FROM customers.prices WHERE product_revision_id in (" +
        " SELECT revision_id FROM products_and_inventory.product_revisions WHERE product_id in (" +
        " SELECT product_id FROM products_and_inventory.products WHERE stock_keeping_unit ilike '%" +
        SKUFilter +
        "%')) AND contract_id in (SELECT contract_id FROM customers.bids_and_contracts WHERE contract_name ilike '%" +
        contractFilter +
        "%')) as total FROM  " +
        " (SELECT pricing_id as id, tat as tat, " +
        " (SELECT row_to_json(con) FROM (SELECT contract_id as id, contract_name as name FROM customers.bids_and_contracts WHERE contract_id = prices.contract_id) con) as contract, " +
        
        " (SELECT row_to_json(rev) FROM (SELECT revision_id as id, hardware_revision, software_revision, product_id, " +
        "     (SELECT row_to_json(prd) FROM (SELECT stock_keeping_unit as sku, clei7 AS clei, nsn as nsn,  "+
        "  (SELECT json_agg(enabledLocs) as enabled FROM (SELECT location_id, product_id,  " +
        "      (select row_to_json(en) from (SELECT enablement_status_id as id, status_description as status FROM products_and_inventory.enablement_statuses where enablement_statuses.enablement_status_id = enabled_status_location.enablement_status_id) en) as enabled_status  " +
        "        FROM products_and_inventory.enabled_status_location where enabled_status_location.product_id = prod.product_id) enabledLocs) as enabled, " +
        "(SELECT row_to_json(platform) FROM (SELECT platform_id as id, platform_description as name FROM products_and_inventory.platforms WHERE platform_id = prod.platform_id) platform) as platform" +
        " FROM products_and_inventory.products prod WHERE product_id = prev.product_id) prd) AS product" +
        " from products_and_inventory.product_revisions prev where revision_id = prices.product_revision_id) rev ) as revision, " +

        " (SELECT row_to_json(st) FROM (SELECT status_id as id, status_name as name FROM customers.contract_status where status_id = prices.status_id) st) as status, " +
        " (SELECT row_to_json(cur) FROM (SELECT currency_type_id as id, currency_name as name FROM purchasing.currency_type where currency_type_id = prices.currency_type_id) cur) as currency, " +
        " (SELECT row_to_json(job) FROM (SELECT job_type_id as id, job_type as name FROM customers.job_types where job_types.job_type_id = prices.job_type_id) job) as jobtype, " +
        " price::money::numeric::float8 as price " +
        " FROM customers.prices WHERE product_revision_id in (" +
        " SELECT revision_id FROM products_and_inventory.product_revisions WHERE product_id in (" +
        " SELECT product_id FROM products_and_inventory.products WHERE stock_keeping_unit ilike '%" +
        SKUFilter +
        "%')) AND contract_id in (SELECT contract_id FROM customers.bids_and_contracts WHERE contract_name ilike '%" +
        contractFilter +
        "%') LIMIT "+pageSize+" OFFSET "+pageIndex*pageSize+" ) p ";
      db.query(selectQuery, (err, data) => {
        if (err) {
          console.log(err);
          res.json({
            success: false,
            msg: "An error occured while querying prices: " + err,
          });
        } else if (data.rowCount > 0) {
          let prices = [];
          if (data.rows[0].prices) {
            prices = data.rows[0].prices;
          }
          res.json({
            success: true,
            prices: prices,
            total: data.rows[0].total,
          });
        } else {
          res.json({
            success: false,
            msg: "No currencies found.",
          });
        }
      });
    });
  }

  getCustomerNames(app,db){
    app.get("/getCustomerNames", (req, res) => {
      let query = `SELECT json_agg(cus) AS "customers" FROM 
      (SELECT customer_id AS id, customer_name AS name FROM customers.customers cus 
        WHERE customer_status_id = (SELECT customer_status_id FROM customers.customer_statuses WHERE customer_status = 'Active') ) cus`
      db.query(query, (err, data) => {
        if (err) {
          console.log(err);
          res.json({
            success: false,
            msg: "An error occured while querying customers.",
          });
        } else {
          res.json({
            success: true,
            customers: data.rows[0].customers,
          });
        }
      });
    });
  }

  getCustomers(app, db) {
    app.get("/getCustomers", (req, res) => {
      let query = `SELECT json_agg(cus) AS "customers" FROM 
      (SELECT customer_id AS id, customer_name AS name, customer_order_prefix as prefix, 

        (SELECT json_agg(bAs) FROM (SELECT address_id AS id, CONCAT(street_1, '@', postal_code) AS name FROM organization.addresses WHERE entity_id = cus.customer_id 
        AND address_type_id = (SELECT address_type_id FROM organization.address_type WHERE address_type_string = 'Billing') ) bAs) AS "billingAddresses", 

        (SELECT json_agg(sAs) FROM (SELECT address_id AS id, CONCAT(street_1, '@', postal_code) AS name FROM organization.addresses WHERE entity_id = cus.customer_id 
        AND address_type_id = (SELECT address_type_id FROM organization.address_type WHERE address_type_string = 'Shipping') ) sAs) AS "shippingAddresses", 

       (SELECT row_to_json(ctax) AS "tax" FROM (SELECT tax_number AS number, tax_id AS id FROM customers.customer_tax_id 
        WHERE customer_id = cus.customer_id) ctax), 
        (SELECT row_to_json(ctype) FROM (SELECT customer_type_id AS id, customer_type AS name FROM customers.customer_types WHERE customer_type_id = cus.customer_type_id) ctype) as type
       FROM customers.customers cus WHERE customer_status_id = (SELECT customer_status_id FROM customers.customer_statuses WHERE customer_status = 'Active') ) cus`
      db.query(query, (err, data) => {
        if (err) {
          console.log(err);
          res.json({
            success: false,
            msg: "An error occured while querying customers.",
          });
        } else if (data.rowCount > 0) {
          res.json({
            success: true,
            customers: data.rows[0].customers,
          })
        } else {
          res.json({
            success: false,
            msg: "No customers found.",
          });
        }
      });
    });
  }

  getContracts(app, db) {
    app.post("/getContracts", async (req, res) => {
      let pageIndex = 0;
      if (!isNaN(req.body.pageIndex)) {
        pageIndex = req.body.pageIndex;
      }
      let pageSize = 10;
      if (!isNaN(req.body.pageSize)) {
        pageSize = req.body.pageSize;
      }
      let customerFilter = "";
      if (req.body.customerFilter) {
        customerFilter = req.body.customerFilter;
      }

      let userFilter = false;
      if (req.body.userFilter) {
        userFilter = req.body.userFilter;
      }

      let nameFilter = "'%%'";
      if (req.body.nameFilter) {
        nameFilter = SqlString.escape("%" + req.body.nameFilter + "%");
      }

      let employeeID = -1;
      if (req.body.employeeID) {
        employeeID = req.body.employeeID;
      }

      let query =
        "SELECT json_agg(all_contracts) as contract_list, (SELECT COUNT(*) FROM customers.bids_and_contracts where contract_name ilike " +
        nameFilter +
        " AND customer_id IN (SELECT customer_id FROM customers.customers WHERE customer_name ILIKE '%" +
        customerFilter +
        "%')) as total from " +
        "(SELECT contract_id as id, " +
        " contract_name as name, " +
        "(SELECT row_to_json(C) as customer FROM  " +
        " (SELECT customer_id as id, customer_name as name,  " +
        "  (SELECT json_agg(t) as tax from  " +
        "    (SELECT tax_id as id, tax_number as number FROM " +
        "		   customers.customer_tax_id WHERE customer_id = cust.customer_id) t) FROM customers.customers cust WHERE customer_id = bids_and_contracts.customer_id) C ) as customer, " +
        "(SELECT row_to_json(jT) FROM " +
        '(SELECT job_type_id as id, job_type as name, default_route_id as "routeID" FROM customers.job_types WHERE job_type_id= bids_and_contracts.job_type_id)' +
        ' jT ) as "jobType", ' +
        "(SELECT row_to_json(cE) FROM " +
        '(SELECT corporate_entity_id as id, corporate_entity_name as name FROM organization.corporate_entities WHERE corporate_entity_id= bids_and_contracts.corporate_entity_id)' +
        ' cE ) as "corporateEntity", ' +
        "(SELECT row_to_json(cT) FROM " +
        "(SELECT currency_type_id as id, currency_name as name FROM purchasing.currency_type WHERE currency_type_id= bids_and_contracts.currency_type_id)" +
        ' cT ) as "currencyType", ' +
        "(SELECT json_agg(t) as tax from  " +
        " (SELECT tax_id as id, tax_number as number FROM " +
        "  customers.customer_tax_id WHERE customer_tax_id = bids_and_contracts.customer_tax_id) t), " +
        ' default_turn_around_time as "TAT", price as "price", ' +
        " warranty_period as warranty, " +
        " (SELECT row_to_json(ship) from  " +
        "  (SELECT ship_method_id as id, concat(shipper_name, ', Priority: ',shipping_priority) as name  " +
        "   FROM sales.shipping_methods  " +
        "   JOIN sales.shippers  " +
        "   ON shipping_methods.shipper_id = shippers.shipper_id  " +
        "   where ship_method_id = bids_and_contracts.ship_method_id) ship) as shipmethod, " +

        "  (SELECT row_to_json(ST) FROM (SELECT status_id as id, status_name as name FROM customers.contract_status WHERE status_id = bids_and_contracts.status_id) ST) as status," +
        "	 (SELECT row_to_json(contact) FROM " +
        "( SELECT employee_id as id, concat(first_name, ' ' , last_name) as name from organization.employees" +
        " WHERE primary_contact_id = employee_id) contact) as contact " +
        " FROM customers.bids_and_contracts WHERE status_id=9";
      if (userFilter === true) {
        query =
          query + " AND primary_contact_id=" + SqlString.escape(employeeID);
      }
      query =
        query +
        " AND customer_id IN (SELECT customer_id FROM customers.customers WHERE customer_name ILIKE '%" +
        customerFilter +
        "%')" +
        " limit " +
        pageSize +
        " offset " +
        pageSize * pageIndex +
        ") all_contracts";
        console.log(query)
      db.query(query, (err, data) => {
        if (data && data.rowCount > 0) {
          res.json({
            success: true,
            contracts: data.rows[0].contract_list,
            total: parseInt(data.rows[0].total),
          });
        } else if (err) {
          res.json({
            success: false,
            msg: "An error occured while querying contracts:\n\n" + err,
          });
        }
      });
    });
  }

  getContractsWithoutPrices(app, db) {
    app.post("/getContractsWithoutPrices", async (req, res) => {
      let pageIndex = 0;
      if (!isNaN(req.body.pageIndex)) {
        pageIndex = req.body.pageIndex;
      }
      let pageSize = 10;
      if (!isNaN(req.body.pageSize)) {
        pageSize = req.body.pageSize;
      }
      let customerFilter = "'%%'";
      if (req.body.customerFilter) {
        customerFilter = req.body.customerFilter;
      }

      let userFilter = false;
      if (req.body.userFilter) {
        userFilter = req.body.userFilter;
      }

      let nameFilter = "'%%'";
      if (req.body.nameFilter) {
        nameFilter = SqlString.escape("%" + req.body.nameFilter + "%");
      }

      let employeeID = -1;
      if (req.body.employeeID) {
        employeeID = req.body.employeeID;
      }

      let query =
        `SELECT json_agg(all_contracts) as contract_list, (SELECT COUNT(*) FROM customers.bids_and_contracts where contract_name ILIKE `+nameFilter+` 
        AND customer_id IN (SELECT customer_id FROM customers.customers WHERE customer_name ILIKE `+customerFilter+`) `
        +(userFilter===true?(`AND primary_contact_id=` + SqlString.escape(employeeID)):``)
        +` ) AS total FROM 
        (SELECT contract_id as id, 
         contract_name as name, aging_value as "agingValue", 
        (SELECT row_to_json(C) as customer FROM  
         (SELECT customer_id as id, customer_name as name,  
          (SELECT json_agg(t) as tax from  
            (SELECT tax_id as id, tax_number as number FROM 
        		   customers.customer_tax_id WHERE customer_id = cust.customer_id) t) FROM customers.customers cust WHERE customer_id = bc.customer_id) C ), 
         default_turn_around_time as TAT, price as price, warranty_period as warranty, 
         (SELECT row_to_json(jT) FROM (SELECT job_type_id AS id, job_type AS name FROM customers.job_types WHERE job_type_id = bc.job_type_id) jT) AS "jobType", 
         (SELECT row_to_json(cE) FROM 
         (SELECT corporate_entity_id as id, corporate_entity_name as name FROM organization.corporate_entities WHERE corporate_entity_id= bc.corporate_entity_id)
          cE ) as "corporateEntity", 
         (SELECT row_to_json(cT) FROM (SELECT currency_type_id AS id, currency_name AS name FROM purchasing.currency_type WHERE currency_type_id = bc.currency_type_id) cT) AS "currencyType" 
         FROM customers.bids_and_contracts bc WHERE status_id=9 and contract_name ilike `+nameFilter+` 
         AND customer_id IN (SELECT customer_id FROM customers.customers WHERE customer_name ILIKE `+customerFilter+`) `
         +(userFilter===true?(`AND primary_contact_id=` + SqlString.escape(employeeID)):``)
         +` LIMIT `+ pageSize+` OFFSET `+ pageSize*pageIndex +` ) all_contracts`;
         console.log(query)
      db.query(query, (err, data) => {
        if (data && data.rowCount > 0) {
          res.json({
            success: true,
            contracts: data.rows[0].contract_list,
          });
        } else if (err) {
          res.json({
            success: false,
            msg: "An error occured while querying contracts:\n\n" + err,
          });
        }
      });
    });
  }

  getShipMethods(app, db) {
    app.get("/getShipMethods", (req, res) => {
      db.query(
        "SELECT * FROM sales.shipping_methods join sales.shippers on shipping_methods.shipper_id = shippers.shipper_id",
        (err, data) => {
          if (err) {
            console.log(err);
            res.json({
              success: false,
              msg: "An error occured while querying Ship Methods.",
            });
          } else if (data.rowCount > 0) {
            let ShipMethods = [];
            data.rows.forEach((row) => {
              ShipMethods.push({
                name: row.shipper_name + ", Priority: " + row.shipping_priority,
                id: row.ship_method_id,
              });
            });

            res.json({ success: true, shipMethods: ShipMethods });
          } else {
            res.json({
              success: false,
              msg: "No Ship Methods found.",
            });
          }
        }
      );
    });
  }

  getJobs(app, db) {
    app.get("/getJobs", (req, res) => {
      db.query(
        "SELECT jt.job_type_id, jt.job_type, (SELECT COUNT(*) FROM customers.prices where prices.job_type_id = jt.job_type_id) as count, uarn.route_name AS route "+
        "FROM customers.job_types jt JOIN revenue_generation.unit_action_route_names uarn ON uarn.route_id = jt.default_route_id ",
        (err, data) => {
          if (err) {
            console.log(err);
            res.json({
              success: false,
              msg: "An error occured while querying Jobs.",
            });
          } else if (data.rowCount > 0) {
            let Jobs = [];
            data.rows.forEach((row) => {
              let temp = {
                name: row.job_type,
                id: row.job_type_id,
                count: row.count,
                routeName: row.route,
              };
              Jobs.push(temp);
            });
            res.json({ success: true, jobs: Jobs });
          } else {
            res.json({
              success: false,
              msg: "No Jobs found.",
            });
          }
        }
      );
    });
  }

  addJob(app, db) {
    app.post("/addJob", (req, res) => {
      if (req.session.userID) {
        db.query(
          "SELECT *, (SELECT json_agg(p) FROM (SELECT web_permission_id as id, permission_name as name FROM web_backend.user_permissions JOIN web_backend.web_permissions ON web_permission_id = permission_id WHERE web_user_id = id) p) as permissions FROM web_backend.web_users WHERE id = '" +
            req.session.userID +
            "' LIMIT 1",
          (err, data) => {
            if (data && data.rowCount === 1) {
              if (
                data.rows[0].permissions.some((p) => p.name === "admin") ||
                data.rows[0].permissions.some(
                  (p) => p.name === "Order-Entry"
                ) ||
                data.rows[0].permissions.some(
                  (p) => p.name === "Senior-Manager"
                )
              ) {
                let jobType = req.body.jobName;
                let routeName = req.body.routeName;
                jobType = jobType.replace(/[^a-zA-Z0-9 ]/g, "");
                db.query(
                  "SELECT * FROM customers.job_types where job_type = '" +
                    jobType +
                    "'",
                  (err2, data2, fields2) => {
                    if (data2.rowCount <= 0) {
                      let jobAddQuery =
                        "INSERT INTO customers.job_types (job_type, default_route_id) VALUES ('" +
                        jobType +
                        "', (SELECT route_id FROM revenue_generation.unit_action_route_names WHERE route_name='" +
                        routeName +
                        "'))";
                      db.query(jobAddQuery, (err3, data3) => {
                        if (err3) {
                          console.log(err3);
                          res.json({
                            success: false,
                            msg: "An error occured while inserting the job.",
                          });
                        } else {
                          ActionTracker.trackAction(
                            "Added job type",
                            jobAddQuery,
                            "customers.job_types",
                            req.session.employeeID,
                            req.session.permissions
                          );
                          res.json({
                            success: true,
                          });
                          return true;
                        }
                      });
                    } else if (err2) {
                      console.log(
                        "An error occured while querying the jobs:\n\n" + err2
                      );

                      res.json({
                        success: false,
                        msg: "An error occured while querying the jobs.",
                      });
                    }
                  }
                );
              } else {
                res.json({
                  success: false,
                  msg: "Unauthorized action",
                });
                return false;
              }
            } else if (err) {
              console.log(
                "An error occured while querying the users:\n\n" + err
              );
              res.json({
                success: false,
                msg: "An error occured while querying the users.",
              });
            } else {
              res.json({
                success: false,
              });
              return false;
            }
          }
        );
      } else {
        res.json({
          success: false,
        });
        return false;
      }
    });
  }
  deletePrice(app, db) {
    app.post("/deletePricing", (req, res) => {
      if (req.session.userID) {
        db.query(
          "SELECT *, (SELECT json_agg(p) FROM (SELECT web_permission_id as id, permission_name as name FROM web_backend.user_permissions JOIN web_backend.web_permissions ON web_permission_id = permission_id WHERE web_user_id = id) p) as permissions FROM web_backend.web_users WHERE id = '" +
            req.session.userID +
            "' LIMIT 1",
          (err, data) => {
            if (data && data.rowCount === 1) {
              if (
                data.rows[0].permissions.some((p) => p.name === "admin") ||
                data.rows[0].permissions.some(
                  (p) => p.name === "Order-Entry"
                ) ||
                data.rows[0].permissions.some(
                  (p) => p.name === "Senior-Manager"
                )
              ) {
                let id = req.body.id;
                if (id >= 0) {
                  let deletePriceQuery =
                    "DELETE FROM customers.prices WHERE pricing_id = " + id;
                  db.query(deletePriceQuery, (err2) => {
                    if (err2) {
                      console.log(err2);
                      res.json({
                        success: false,
                        msg:
                          "Something went wrong while deleting the price: " +
                          err2,
                      });
                    } else {
                      ActionTracker.trackAction(
                        "Deleted Price",
                        deletePriceQuery,
                        "customers.prices",
                        req.session.employeeID,
                        req.session.permissions
                      );

                      res.json({ success: true });
                    }
                  });
                } else {
                  res.json({
                    success: false,
                    msg:
                      "An invalid Price ID was passed. Please refresh and try again.",
                  });
                }
              } else {
                res.json({
                  success: false,
                  msg: "You do not have permission to do this.",
                });
              }
            } else {
              res.json({
                success: false,
                msg: "No user found with your credentials.",
              });
            }
          }
        );
      } else {
        res.json({ success: false, msg: "You must be logged in." });
      }
    });
  }
  deleteJob(app, db) {
    app.post("/deleteJob", (req, res) => {
      if (req.session.userID) {
        db.query(
          "SELECT *, (SELECT json_agg(p) FROM (SELECT web_permission_id as id, permission_name as name FROM web_backend.user_permissions JOIN web_backend.web_permissions ON web_permission_id = permission_id WHERE web_user_id = id) p) as permissions FROM web_backend.web_users WHERE id = '" +
            req.session.userID +
            "' LIMIT 1",
          (err, data) => {
            if (data && data.rowCount === 1) {
              if (
                data.rows[0].permissions.some((p) => p.name === "admin") ||
                data.rows[0].permissions.some(
                  (p) => p.name === "Order-Entry"
                ) ||
                data.rows[0].permissions.some(
                  (p) => p.name === "Senior-Manager"
                )
              ) {
                let id = req.body.id;
                if (id >= 0) {
                  let deleteJobQuery =
                    "DELETE FROM customers.job_types WHERE job_type_id = " + id;
                  db.query(deleteJobQuery, (err2) => {
                    if (err2) {
                      console.log(err2);
                      res.json({
                        success: false,
                        msg:
                          "Something went wrong while deleting the job: " +
                          err2,
                      });
                    } else {
                      ActionTracker.trackAction(
                        "Deleted Job",
                        deleteJobQuery,
                        "customers.job_types",
                        req.session.employeeID,
                        req.session.permissions
                      );
                      res.json({ success: true });
                    }
                  });
                } else {
                  res.json({
                    success: false,
                    msg:
                      "An invalid job ID was passed. Please refresh and try again.",
                  });
                }
              } else {
                res.json({
                  success: false,
                  msg: "You do not have permission to do this.",
                });
              }
            } else {
              res.json({
                success: false,
                msg: "No user found with your credentials.",
              });
            }
          }
        );
      } else {
        res.json({ success: false, msg: "You must be logged in." });
      }
    });
  }
  deleteContract(app, db) {
    app.post("/deleteContract", (req, res) => {
      if (req.session.userID) {
        db.query(
          "SELECT *, (SELECT json_agg(p) FROM (SELECT web_permission_id as id, permission_name as name FROM web_backend.user_permissions JOIN web_backend.web_permissions ON web_permission_id = permission_id WHERE web_user_id = id) p) as permissions FROM web_backend.web_users WHERE id = '" +
            req.session.userID +
            "' LIMIT 1",
          (err, data) => {
            if (data && data.rowCount === 1) {
              if (
                data.rows[0].permissions.some((p) => p.name === "admin") ||
                data.rows[0].permissions.some(
                  (p) => p.name === "Order-Entry"
                ) ||
                data.rows[0].permissions.some(
                  (p) => p.name === "Senior-Manager"
                )
              ) {
                let id = req.body.id;
                if (id >= 0) {
                  let deleteContractQuery =
                    "DELETE FROM customers.bids_and_contracts WHERE contract_id = " +
                    id;
                  db.query(deleteContractQuery, (err2) => {
                    if (err2) {
                      console.log(err2);
                      res.json({
                        success: false,
                        msg:
                          "Something went wrong while deleting the Contract: " +
                          err2,
                      });
                    } else {
                      ActionTracker.trackAction(
                        "Deleted contract and Supported Jobs",
                        deleteContractQuery,
                        "customers.bids_and_contracts",
                        req.session.employeeID,
                        req.session.permissions
                      );
                      res.json({ success: true });
                    }
                  });
                } else {
                  res.json({
                    success: false,
                    msg:
                      "An invalid Contract ID was passed. Please refresh and try again.",
                  });
                }
              } else {
                res.json({
                  success: false,
                  msg: "You do not have permission to do this.",
                });
              }
            } else {
              res.json({
                success: false,
                msg: "No user found with your credentials.",
              });
            }
          }
        );
      } else {
        res.json({ success: false, msg: "You must be logged in." });
      }
    });
  }

  savePrice(app, db) {
    app.post("/savePricing", (req, res) => {
      if (req.session.userID) {
        db.query(
          "SELECT *, (SELECT json_agg(p) FROM (SELECT web_permission_id as id, permission_name as name FROM web_backend.user_permissions JOIN web_backend.web_permissions ON web_permission_id = permission_id WHERE web_user_id = id) p) as permissions FROM web_backend.web_users WHERE id = '" +
            req.session.userID +
            "' LIMIT 1",
          (err, data) => {
            if (data && data.rowCount === 1) {
              if (
                data.rows[0].permissions.some((p) => p.name === "admin") ||
                data.rows[0].permissions.some(
                  (p) => p.name === "Order-Entry"
                ) ||
                data.rows[0].permissions.some(
                  (p) => p.name === "Senior-Manager"
                )
              ) {
                let id = req.body.id;
                let contractID = req.body.contract.id;
                let productID = req.body.sku.id;
                let revID = req.body.revision.id;
                let jobID = req.body.job.id;
                let currencyID = req.body.currency.id;
                let price = req.body.price;

                if (
                  !(contractID >= 0) || //Validate input
                  !(productID >= 0) ||
                  !(revID >= 0 || revID === -1) ||
                  !(jobID >= 0) ||
                  !(currencyID >= 0) ||
                  !(price >= 0)
                ) {
                  res.json({ success: false, msg: "Invalid input received" });
                  return;
                }

                if (id === -1) {
                  //new price
                  let insertPriceQuery =
                    "INSERT INTO customers.prices(" +
                    "contract_id, product_revision_id, currency_type_id, job_type_id, price) " +
                    "VALUES (" +
                    contractID +
                    ", " +
                    revID +
                    ", " +
                    currencyID +
                    ", " +
                    jobID +
                    ", '" +
                    price +
                    "')";
                  db.query(insertPriceQuery, (err2) => {
                    if (err2) {
                      res.json({
                        success: false,
                        msg:
                          "Something went wrong while inserting the price: " +
                          err2,
                      });
                    } else {
                      ActionTracker.trackAction(
                        "Added Price",
                        insertPriceQuery,
                        "customers.prices",
                        req.session.employeeID,
                        req.session.permissions
                      );
                      res.json({ success: true });
                    }
                  });
                } else if (id >= 0) {
                  // update price
                  db.query(
                    "SELECT * FROM customers.prices WHERE pricing_id = '" +
                      id +
                      "'",
                    (err2, data2) => {
                      if (err2) {
                        res.json({
                          success: false,
                          msg:
                            "Something went wrong while querying the price. " +
                            err2,
                        });
                      } else {
                        let updatePriceQuery =
                          "UPDATE customers.prices " +
                          "SET contract_id = " +
                          contractID +
                          ", product_revision_id = " +
                          revID +
                          ", currency_type_id = " +
                          currencyID +
                          ", job_type_id = " +
                          jobID +
                          ", price = " +
                          price +
                          " WHERE pricing_id = " +
                          id;
                        db.query(updatePriceQuery, (err3, data3) => {
                          if (err3) {
                            res.json({
                              success: false,
                              msg:
                                "Something went wrong while updating the price. " +
                                err3,
                            });
                          } else {
                            ActionTracker.trackAction(
                              "Updated Price",
                              updatePriceQuery,
                              "customers.prices",
                              req.session.employeeID,
                              req.session.permissions
                            );
                            res.json({ success: true });
                          }
                        });
                      }
                    }
                  );
                }
              } else {
                res.json({
                  success: false,
                  msg: "Unauthorized action",
                });
                return false;
              }
            } else if (err) {
              console.log(
                "An error occured while querying the users:\n\n" + err
              );
              res.json({
                success: false,
                msg: "An error occured while querying the users.",
              });
            } else {
              res.json({
                success: false,
              });
              return false;
            }
          }
        );
      } else {
        res.json({
          success: false,
        });
        return false;
      }
    });
  }

  saveContract(app, db) {
    app.post("/saveContract", (req, res) => {
      if (req.session.userID) {
        db.query(
          "SELECT *, (SELECT json_agg(p) FROM (SELECT web_permission_id as id, permission_name as name FROM web_backend.user_permissions JOIN web_backend.web_permissions ON web_permission_id = permission_id WHERE web_user_id = id) p) as permissions FROM web_backend.web_users WHERE id = '" +
            req.session.userID +
            "' LIMIT 1",
          (err, data) => {
            if (data && data.rowCount === 1) {
              if (
                data.rows[0].permissions.some((p) => p.name === "admin") ||
                data.rows[0].permissions.some(
                  (p) => p.name === "Order-Entry"
                ) ||
                data.rows[0].permissions.some(
                  (p) => p.name === "Senior-Manager"
                )
              ) {
                let id = req.body.id;
                if (!Number.isInteger(id)) {
                  res.json({
                    success: false,
                    msg: "An error occured while parsing contract ID.",
                  });
                  return;
                }

                let name = req.body.name;
                name = name.replace(/[^a-zA-Z0-9 ]/g, "");
                let customerName = req.body.customerName;
                let taxID = req.body.tax.id===undefined?'null':req.body.tax.id;
                let shipMethodID = req.body.shipMethod?req.body.shipMethod.id:"null";
                let contactID = req.body.contact?req.body.contact.id:1;
                let TAT = req.body.TAT;
                let warranty = req.body.warranty;
                let price = req.body.price.replace("$","");
                let currencyTypeName = req.body.currencyTypeName;
                let jobTypeName = req.body.jobTypeName;
                let corporateEntity = req.body.corporateEntity;
                let agingValue = req.body.agingValue;

                //Validate Input
                if (
                  !customerID ||
                  !Number.isInteger(customerID) ||
                  !contactID ||
                  !Number.isInteger(contactID) ||
                  !TAT ||
                  !Number.isInteger(parseInt(TAT))
                ) {
                  res.json({
                    success: false,
                    msg: "Invalid input. Please try again.",
                  });
                }

                if (id === -1) {
                  //This means its a new contract to be INSERTED
                  db.query(
                    "SELECT * FROM customers.bids_and_contracts where contract_name = '" +
                      name +
                      "'",
                    (err2, data2, fields2) => {
                      if (data2 && data2.rowCount <= 0) {
                        let contractInsertQuery =
                          "INSERT INTO customers.bids_and_contracts (default_turn_around_time, primary_contact_id, warranty_period, ship_method_id, customer_id, customer_tax_id, contract_name, status_id, price, currency_type_id, job_type_id, aging_value)" +
                          " VALUES (" +
                          parseInt(TAT) +
                          ", " +
                          contactID +
                          "," +
                          parseInt(warranty) +
                          ", " +
                          shipMethodID +
                          ", (SELECT customer_id FROM customers.customers WHERE customer_name = '" +
                          customerID +
                          "'), " +
                          taxID +
                          ", '" +
                          name +
                          "', 9,"+
                          " '$"+price+"',"+
                          " (SELECT currency_type_id FROM purchasing.currency_type WHERE currency_name = '"+currencyTypeName+"'),"+
                          " (SELECT job_type_id FROM customers.job_types WHERE job_type = '"+jobTypeName+"'), "
                          +(agingValue===""?"NULL":agingValue)+") returning contract_id AS contract_id;";
                        db.query(contractInsertQuery, (err3, data3) => {
                          if (data3 && data3.rowCount === 1) {
                            let ActionTracker = new Atrack();
                            
                            ActionTracker.trackAction(
                              "Added Contract",
                              contractInsertQuery,
                              "customers.contract",
                              req.session.employeeID,
                              req.session.permissions
                            );
                            
                            res.json({
                              success: true,
                              contractID: data3.rows[0].contract_id,
                            });
                          } else if (err3) {
                            res.json({
                              success: false,
                              msg: "An error occured while querying contract: " + err3,
                            });
                          }
                        });
                      } else if (err2) {
                        console.log(
                          "An error occured while querying contract:\n\n" + err2
                        );

                        res.json({
                          success: false,
                          msg: "An error occured while querying contract.",
                        });
                      } else {
                        res.json({
                          success: false,
                          msg: "A contract by this name already exists",
                        });
                      }
                    }
                  );
                } else {
                  //this means its an existing contract to be UPDATED
                  let contractUpdateQuery =
                    "UPDATE customers.bids_and_contracts SET default_turn_around_time = " +
                    parseInt(TAT) +
                    ", primary_contact_id = " +
                    contactID +
                    ", warranty_period = " +
                    parseInt(warranty) +
                    ", ship_method_id = " +
                    shipMethodID +
                    ", customer_id = " +
                    customerID +
                    ", customer_tax_id = " +
                    taxID +
                    " , contract_name = '" +
                    name +
                    " , corporate_entity_id = (SELECT corporate_entity_id FROM organization.corporate_entities WHERE corporate_entity_name = '" +
                    corporateEntity +
                    "') WHERE contract_id = " +
                    id;
                  db.query(contractUpdateQuery, (err3, data3) => {
                    if (!err3) {
                      ActionTracker.trackAction(
                        "Contract Updated",
                        contractUpdateQuery,
                        "customers.bids_and_contracts",
                        req.session.employeeID,
                        req.session.permissions
                      );
                      res.json({ success: true });
                    } else {
                      res.json({
                        success: false,
                        msg:
                          "An error occured while updating contract: " + err3,
                      });
                    }
                  });
                }
              } else {
                res.json({
                  success: false,
                  msg: "Unauthorized action",
                });
                return false;
              }
            } else if (err) {
              console.log(
                "An error occured while querying the users:\n\n" + err
              );
              res.json({
                success: false,
                msg: "An error occured while querying the users.",
              });
            } else {
              res.json({
                success: false,
              });
              return false;
            }
          }
        );
      } else {
        res.json({
          success: false,
        });
        return false;
      }
    });
  }
}

module.exports = ContractRouter;