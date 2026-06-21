const e = require("express");
const de = require("deasync");
const Atrack = require("../common/ActionTracker");
const dotenv = require("dotenv").config({ path: __dirname + "/.env" });
const fs = require("fs");
const SqlString = require("sqlstring");
const pgsql = require("pg").Pool;
const { count } = require("console");

var dbHouse = new pgsql({
  host: process.env.DBIP,
  port: process.env.DBPORT,
  user: process.env.DBUSER,
  password: process.env.DBPASS,
  database: process.env.HISTORYSCHEMA,
});

class PortalManagementRouter {
    constructor(app, db) {
        this.saveOrderUpdates(app,db);
        this.getContractActiveOrders(app,db);
        this.getAllCities(app,db);
        this.getAllStates(app,db);
        this.saveAddressUpdates(app,db);
        this.submitNewAddress(app,db);
        this.deleteAddress(app,db);
        this.getShippingAddressesFiltered(app,db);
        this.getShippingAddresses(app,db);  
        this.getTechnicians(app,db);
        this.getSalesStaff(app,db);
        this.submitCPMUpdate(app,db);
        this.submitNewTechnician(app,db);
        this.saveTechnicianUpdates(app,db);
        dbHouse = new pgsql({
            host: process.env.DBIP,
            port: process.env.DBPORT,
            user: process.env.DBUSER,
            password: process.env.DBPASS,
            database: process.env.HISTORYSCHEMA,
        });
    }

    saveOrderUpdates(app,db){
        app.post("/saveOrderUpdates", (req,res) => {
            db.query(
                "SELECT *, (SELECT json_agg(p) FROM (SELECT web_permission_id as id, permission_name as name FROM web_backend.user_permissions JOIN web_backend.web_permissions ON web_permission_id = permission_id WHERE web_user_id = id) p) as permissions FROM web_backend.web_users WHERE id = '" +
                  req.session.userID +
                  "' LIMIT 1",
                (err, data) => {
                  if (data && data.rowCount === 1) {
                    if (
                      data.rows[0].permissions.some((p) => p.name === "admin") ||
                      data.rows[0].permissions.some(
                        (p) => p.name === "Sales"
                      ) ||
                      data.rows[0].permissions.some(
                        (p) => p.name === "Senior-Manager"
                      )
                    ) {
                        let ActionTracker = new Atrack()
                        let customerOrderID = req.body.customerOrderID
                        let shippingDate = req.body.shippingDate
                        let shippingAddress = req.body.shippingAddress.replace(", , ", ", ")

                        let street2
                        let suite
                        let city
                        let state
                        let country
                        let postalCode

                        let remaining
                        let street1 = shippingAddress.split(", ")[0]
                        if (shippingAddress.split(", ").length === 2){
                            remaining = shippingAddress.split(", ")[1].split(" ")
                        } else if (shippingAddress.split(", ").length === 3){
                            remaining = shippingAddress.split(", ")[2].split(" ")
                        } else if (shippingAddress.split(", ").length === 4){
                            remaining = shippingAddress.split(", ")[3].split(" ")
                        }
                        if (remaining.length === 4){
                            city = remaining[0]
                            state = remaining[1]
                            country = remaining[2]
                            postalCode = remaining[3]
                        } else {
                            city = remaining[0]
                            state = remaining[1]
                            country = remaining[2]
                            postalCode = remaining[3] + remaining[4]
                        }

                        let addressQuery = "street_1 = " + SqlString.escape(street1) + " AND city = " + SqlString.escape(city) + " AND state_province = " 
                        + SqlString.escape(state) + " AND country = " + SqlString.escape(country) + " AND postal_code = " + SqlString.escape(postalCode)

                        if (street2){
                            addressQuery += " AND street_2 = " + SqlString.escape(street2)
                        }

                        if (suite){
                            addressQuery += " AND suite = " + SqlString.escape(suite)
                        }

                        let updateQuery = `UPDATE sales.customer_orders SET shipping_address_id = (SELECT address_id FROM organization.addresses WHERE `+addressQuery+` ), 
                        shipping_date = `+SqlString.escape(shippingDate)+` WHERE customer_order_id = ` + SqlString.escape(customerOrderID)

                        db.query(updateQuery, (err1, data1) => {
                            if (err1){
                                res.json({
                                    success: false,
                                    msg: "An error occurred while updating the selected active order - " + err1,
                                })
                            } else {
                                ActionTracker.trackAction(
                                  "Updated selected active order from Portal Management.",
                                  updateQuery,
                                  "sales.customer_orders",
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
            })
        })
    }

    getContractActiveOrders(app,db){
        app.post("/getContractActiveOrders", (req,res) => {
            let pageIndex = 0;
            if (!isNaN(req.body.pageIndex)) {
              pageIndex = req.body.pageIndex;
            }
            let pageSize = 10;
            if (!isNaN(req.body.pageSize)) {
              pageSize = req.body.pageSize;
            }
            let contractID = req.body.contractID

            let selectQuery = `SELECT json_agg(aOs) AS "activeOrders", (SELECT COUNT(*) FROM sales.customer_orders WHERE contract_id = `+SqlString.escape(contractID)+`) AS total 
            FROM (SELECT customer_order_id AS id, purchase_order AS "pO", shipping_date AS "shippingDate", 
            (SELECT row_to_json(sa) AS "shippingAddress" FROM (SELECT address_id AS id, CONCAT(street_1, ', ',street_2, ', ',suite, ', ',city, ' ',state_province, ' ',country, ' ',postal_code) AS name, 
            suite AS suite, street_1 AS "street1", street_2 AS "street2", city AS city, state_province AS "stateProvince", country AS country, postal_code AS "postalCode" 
            FROM organization.addresses WHERE address_id = co.shipping_address_id) sa) FROM sales.customer_orders co WHERE contract_id = `+SqlString.escape(contractID)+` limit ` +
            pageSize +` offset ` +pageSize * pageIndex +`) aOs`

            db.query(selectQuery, (err,data) => {
                if (err){
                    res.json({
                        success: false,
                        msg: "An error occurred while querying active orders for the currently selected contract - " + err,
                    })
                } else if (data.rowCount < 1) {
                    res.json({
                        success: true,
                        activeOrders: [],
                        total:0
                    })
                } else {
                    res.json({
                        success: true,
                        activeOrders: data.rows[0].activeOrders,
                        total: data.rows[0].total
                    })
                }
            })
        })
    }

    getAllCities(app,db){
        app.get("/getAllCities", (req,res) => {
            db.query("SELECT DISTINCT city FROM organization.addresses ORDER BY city", (err,data) => {
                if (err){
                    res.json({
                        success: false,
                        msg: "An error occurred while querying all cities - " + err,
                    })
                } else {
                    res.json({
                        success: true,
                        cities: data.rows,
                    })
                }
            })
        })
    }

    getAllStates(app,db){
        app.get("/getAllStates", (req,res) => {
            db.query("SELECT DISTINCT state_province FROM organization.addresses ORDER BY state_province", (err,data) => {
                if (err){
                    res.json({
                        success: false,
                        msg: "An error occurred while querying all states - " + err,
                    })
                } else {
                    res.json({
                        success: true,
                        states: data.rows,
                    })
                }
            })
        })
    }

    saveAddressUpdates(app,db){
        app.post("/saveAddressUpdates", (req,res) =>{
            db.query(
                "SELECT *, (SELECT json_agg(p) FROM (SELECT web_permission_id as id, permission_name as name FROM web_backend.user_permissions JOIN web_backend.web_permissions ON web_permission_id = permission_id WHERE web_user_id = id) p) as permissions FROM web_backend.web_users WHERE id = '" +
                  req.session.userID +
                  "' LIMIT 1",
                (err, data) => {
                  if (data && data.rowCount === 1) {
                    if (
                      data.rows[0].permissions.some((p) => p.name === "admin") ||
                      data.rows[0].permissions.some(
                        (p) => p.name === "Sales"
                      ) ||
                      data.rows[0].permissions.some(
                        (p) => p.name === "Senior-Manager"
                      )
                    ) {
                        let ActionTracker = new Atrack()
                        
                        let suite = req.body.suite===""?"NULL":req.body.suite
                        let street1 = req.body.street1
                        let street2 = req.body.street2===""?"NULL":req.body.street2
                        let city = req.body.city
                        let stateProvince = req.body.stateProvince
                        let country = req.body.country
                        let postalCode = req.body.postalCode
                        let firstName = req.body.firstName===""?"NULL":req.body.firstName
                        let lastName = req.body.lastName===""?"NULL":req.body.lastName
                        let email = req.body.email===""?"NULL":req.body.email
                        let phoneNumber = req.body.phoneNumber===""?"NULL":req.body.phoneNumber
                        let addressID = req.body.addressID

                        let updateQuery = `UPDATE organization.addresses SET suite=`+suite+`, street_1=`+SqlString.escape(street1)+`, street_2=`+SqlString.escape(street2)+`, city=`+SqlString.escape(city)+`, 
                        state_province=`+SqlString.escape(stateProvince)+`, country=`+SqlString.escape(country)+`, postal_code=`+SqlString.escape(postalCode)+`, receiver_first_name=`+SqlString.escape(firstName)+`, 
                        receiver_last_name=`+SqlString.escape(lastName)+`, receiver_phone_number=`+SqlString.escape(phoneNumber)+`, receiver_email_address=`+SqlString.escape(email)+` WHERE address_id = ` + SqlString.escape(addressID)

                        db.query(updateQuery, (err1, data1) => {
                            if (err1) {
                                res.json({
                                    success: false,
                                    msg: "An error occurred while updating the selected address - " + err1,
                                })
                            } else {
                                ActionTracker.trackAction(
                                  "Updated selected address from Portal Management.",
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
                    }
                } else {
                    res.json({
                      success: false,
                      msg: "You do not have permission to do this.",
                    });
                }
            })
        })
    }

    submitNewAddress(app,db){
        app.post("/submitNewAddress", (req,res) =>{
            db.query(
                "SELECT *, (SELECT json_agg(p) FROM (SELECT web_permission_id as id, permission_name as name FROM web_backend.user_permissions JOIN web_backend.web_permissions ON web_permission_id = permission_id WHERE web_user_id = id) p) as permissions FROM web_backend.web_users WHERE id = '" +
                  req.session.userID +
                  "' LIMIT 1",
                (err, data) => {
                  if (data && data.rowCount === 1) {
                    if (
                      data.rows[0].permissions.some((p) => p.name === "admin") ||
                      data.rows[0].permissions.some(
                        (p) => p.name === "Sales"
                      ) ||
                      data.rows[0].permissions.some(
                        (p) => p.name === "Senior-Manager"
                      )
                    ) {
                        let ActionTracker = new Atrack()
                        
                        let suite = req.body.suite===""?"NULL":req.body.suite
                        let street1 = req.body.street1
                        let street2 = req.body.street2===""?"NULL":req.body.street2
                        let city = req.body.city
                        let stateProvince = req.body.stateProvince
                        let country = req.body.country
                        let postalCode = req.body.postalCode
                        let firstName = req.body.firstName===""?"NULL":req.body.firstName
                        let lastName = req.body.lastName===""?"NULL":req.body.lastName
                        let email = req.body.email===""?"NULL":req.body.email
                        let phoneNumber = req.body.phoneNumber===""?"NULL":req.body.phoneNumber
                        let customerName = req.body.customerName

                        let insertQuery = `INSERT INTO organization.addresses (suite, street_1, street_1, city, state_province, country, postal_code, entity_id, receiver_first_name, 
                            receiver_last_name, receiver_phone_number, receiver_email_address, address_type_id, address_status_id) VALUES ('`+SqlString.escape(suite)+`','`+SqlString.escape(street1)+`','`+SqlString.escape(street2)+`',
                            '`+SqlString.escape(city)+`','`+SqlString.escape(stateProvince)+`','`+SqlString.escape(country)+`','`+SqlString.escape(postalCode)+`', 
                            (SELECT customer_id FROM customers.customers WHERE customer_name ILIKE '`+SqlString.escape(customerName)+`'),'`+SqlString.escape(firstName)+`',
                            '`+SqlString.escape(lastName)+`','`+SqlString.escape(phoneNumber)+`','`+SqlString.escape(email)+`',2, 1)`

                        db.query(insertQuery, (err1, data1) => {
                            if (err1) {
                                res.json({
                                    success: false,
                                    msg: "An error occurred while inserting the new address - " + err1,
                                })
                            } else {
                                ActionTracker.trackAction(
                                  "Inserted new address from Portal Management.",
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
                    }
                } else {
                    res.json({
                      success: false,
                      msg: "You do not have permission to do this.",
                    });
                }
            })
        })
    }

    deleteAddress(app,db){
        app.post("/deleteAddress", (req,res) =>{
            db.query(
                "SELECT *, (SELECT json_agg(p) FROM (SELECT web_permission_id as id, permission_name as name FROM web_backend.user_permissions JOIN web_backend.web_permissions ON web_permission_id = permission_id WHERE web_user_id = id) p) as permissions FROM web_backend.web_users WHERE id = '" +
                  req.session.userID +
                  "' LIMIT 1",
                (err, data) => {
                  if (data && data.rowCount === 1) {
                    if (
                      data.rows[0].permissions.some((p) => p.name === "admin") ||
                      data.rows[0].permissions.some(
                        (p) => p.name === "Sales"
                      ) ||
                      data.rows[0].permissions.some(
                        (p) => p.name === "Senior-Manager"
                      )
                    ) {
                        let ActionTracker = new Atrack()
                        
                        let addressID = req.body.addressID

                        let deleteQuery = "UPDATE organization.addresses SET address_status_id = 0 WHERE address_id = " + SqlString.escape(addressID)

                        db.query(deleteQuery, (err1, data1) => {
                            if (err1) {
                                res.json({
                                    success: false,
                                    msg: "An error occurred while deleting the selected address - " + err1,
                                })
                            } else {
                                ActionTracker.trackAction(
                                  "Deleted selected address from Portal Management.",
                                  deleteQuery,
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
                } else {
                    res.json({
                      success: false,
                      msg: "You do not have permission to do this.",
                    });
                }
            })
        })
    }

    getShippingAddressesFiltered(app,db){
        app.post("/getShippingAddressesFiltered", (req,res) => {
            let pageIndex = 0;
            if (!isNaN(req.body.pageIndex)) {
              pageIndex = req.body.pageIndex;
            }
            let pageSize = 10;
            if (!isNaN(req.body.pageSize)) {
              pageSize = req.body.pageSize;
            }
            let cityFilter = "";
            if (req.body.cityFilter) {
              cityFilter = req.body.cityFilter;
            }
            let stateFilter = "";
            if (req.body.stateFilter) {
              stateFilter = req.body.stateFilter;
            }
    
            let selectQuery = `SELECT json_agg(ad) AS addresses FROM (SELECT address_id AS id, CONCAT(suite, ', ',street_1, ', ',street_2, ', ',city, ' ',state_province, ' ',country, ' ',postal_code) AS name, 
            suite AS suite, street_1 AS "street1", street_2 AS "street2", city AS city, state_province AS "stateProvince", country AS country, postal_code AS "postalCode", receiver_first_name AS "firstName", 
            receiver_last_name AS "lastName", receiver_phone_number AS "phoneNumber", receiver_email_address AS "email" 
            FROM organization.addresses WHERE address_status_id = 1 AND address_type_id = 2 AND city ILIKE '%`+cityFilter+`%' AND state_province ILIKE '%`+stateFilter+`%' ORDER BY suite, city LIMIT `+pageSize+` OFFSET `+pageSize*pageIndex+`) ad`
    
            db.query(selectQuery, (err, data) => {
                if (err){
                    res.json({
                        success: false,
                        msg: "An error occurred while querying the filtered address list - " + err,
                    })
                } else {
                    let selectCountQuery = `SELECT COUNT(*) AS total FROM organization.addresses WHERE address_status_id = 1 AND address_type_id = 2 AND city ILIKE '%`+cityFilter+`%' AND state_province ILIKE '%`+stateFilter+`%'`
                    db.query(selectCountQuery, (err1, data1) => {
                        if (err1){
                            res.json({
                                success: false,
                                msg: "An error occurred while counting the filtered address list - " + err1,
                            })
                        } else {
                            res.json({
                                success: true,
                                addresses: data.rows[0].addresses,
                                total: data1.rows[0].total,
                            })
                        }
                    })
                }
            })
        })
    }

    saveTechnicianUpdates(app,db){
        app.post("/saveTechnicianUpdates", (req,res) => {
            db.query(
                "SELECT *, (SELECT json_agg(p) FROM (SELECT web_permission_id as id, permission_name as name FROM web_backend.user_permissions JOIN web_backend.web_permissions ON web_permission_id = permission_id WHERE web_user_id = id) p) as permissions FROM web_backend.web_users WHERE id = '" +
                  req.session.userID +
                  "' LIMIT 1",
                (err, data) => {
                  if (data && data.rowCount === 1) {
                    if (
                      data.rows[0].permissions.some((p) => p.name === "admin") ||
                      data.rows[0].permissions.some(
                        (p) => p.name === "Sales"
                      ) ||
                      data.rows[0].permissions.some(
                        (p) => p.name === "Senior-Manager"
                      )
                    ) {
                        let ActionTracker = new Atrack()
                        let firstName = req.body.firstName
                        let lastName = req.body.lastName
                        let title = req.body.title
                        let email = req.body.email
                        let phone = req.body.phone
                        let shippingAddress = req.body.shippingAddress.replace(", , ", ", ")

                        let street2
                        let suite
                        let city
                        let state
                        let country
                        let postalCode

                        let remaining
                        let street1 = shippingAddress.split(", ")[0]
                        if (shippingAddress.split(", ").length === 2){
                            remaining = shippingAddress.split(", ")[1].split(" ")
                        } else if (shippingAddress.split(", ").length === 3){
                            remaining = shippingAddress.split(", ")[2].split(" ")
                        } else if (shippingAddress.split(", ").length === 4){
                            remaining = shippingAddress.split(", ")[3].split(" ")
                        }
                        if (remaining.length === 4){
                            city = remaining[0]
                            state = remaining[1]
                            country = remaining[2]
                            postalCode = remaining[3]
                        } else {
                            city = remaining[0]
                            state = remaining[1]
                            country = remaining[2]
                            postalCode = remaining[3] + remaining[4]
                        }

                        let addressQuery = "street_1 = " + SqlString.escape(street1) + " AND city = " + SqlString.escape(city) + " AND state_province = " 
                        + SqlString.escape(state) + " AND country = " + SqlString.escape(country) + " AND postal_code = " + SqlString.escape(postalCode)

                        if (street2){
                            addressQuery += " AND street_2 = " + SqlString.escape(street2)
                        }

                        if (suite){
                            addressQuery += " AND suite = " + SqlString.escape(suite)
                        }

                        let contractID = req.body.contractID

                        let updateQuery = `UPDATE customers.external_technicians SET first_name = `+SqlString.escape(firstName)+`, last_name = `+SqlString.escape(lastName)+
                        `, title = `+SqlString.escape(title)+`, email = `+SqlString.escape(email)+`, phone = 
                        `+SqlString.escape(phone)+`, address_id = (SELECT address_id FROM organization.addresses WHERE address_status_id = 1 AND `+addressQuery+` ) WHERE contract_id = `+SqlString.escape(contractID)

                        console.log(updateQuery)

                        db.query(updateQuery, (err1, data1) => {
                            if(err1){
                                res.json({
                                    success: false,
                                    msg: "An error occurred while updating the selected technician of the selected contract - " + err1,
                                })
                            } else {
                                ActionTracker.trackAction(
                                  "Updated selected technician details.",
                                  updateQuery,
                                  "customers.external_technicians",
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
            })
        })
    }

    submitNewTechnician(app,db){
        app.post("/submitNewTechnician", (req,res) => {
            db.query(
                "SELECT *, (SELECT json_agg(p) FROM (SELECT web_permission_id as id, permission_name as name FROM web_backend.user_permissions JOIN web_backend.web_permissions ON web_permission_id = permission_id WHERE web_user_id = id) p) as permissions FROM web_backend.web_users WHERE id = '" +
                  req.session.userID +
                  "' LIMIT 1",
                (err, data) => {
                  if (data && data.rowCount === 1) {
                    if (
                      data.rows[0].permissions.some((p) => p.name === "admin") ||
                      data.rows[0].permissions.some(
                        (p) => p.name === "Sales"
                      ) ||
                      data.rows[0].permissions.some(
                        (p) => p.name === "Senior-Manager"
                      )
                    ) {
                        let ActionTracker = new Atrack()
                        let firstName = req.body.firstName
                        let lastName = req.body.lastName
                        let title = req.body.title
                        let email = req.body.email
                        let phone = req.body.phone
                        let shippingAddress = req.body.shippingAddress.replace(", , ", ", ")

                        let street2
                        let suite
                        let city
                        let state
                        let country
                        let postalCode

                        let remaining
                        let street1 = shippingAddress.split(", ")[0]
                        if (shippingAddress.split(", ").length === 2){
                            remaining = shippingAddress.split(", ")[1].split(" ")
                        } else if (shippingAddress.split(", ").length === 3){
                            remaining = shippingAddress.split(", ")[2].split(" ")
                        } else if (shippingAddress.split(", ").length === 4){
                            remaining = shippingAddress.split(", ")[3].split(" ")
                        }
                        if (remaining.length === 4){
                            city = remaining[0]
                            state = remaining[1]
                            country = remaining[2]
                            postalCode = remaining[3]
                        } else {
                            city = remaining[0]
                            state = remaining[1]
                            country = remaining[2]
                            postalCode = remaining[3] + remaining[4]
                        }

                        let addressQuery = "street_1 = " + SqlString.escape(street1) + " AND city = " + SqlString.escape(city) + " AND state_province = " 
                        + SqlString.escape(state) + " AND country = " + SqlString.escape(country) + " AND postal_code = " + SqlString.escape(postalCode)

                        if (street2){
                            addressQuery += " AND street_2 = " + SqlString.escape(street2)
                        }

                        if (suite){
                            addressQuery += " AND suite = " + SqlString.escape(suite)
                        }

                        let contractID = req.body.contractID

                        let insertQuery = `INSERT INTO customers.external_technicians (first_name, last_name, title, email, phone, address_id, contract_id) 
                        VALUES (`+SqlString.escape(firstName)+`, `+SqlString.escape(lastName)+`, `+SqlString.escape(title)+`, `+SqlString.escape(email)+`, 
                        `+SqlString.escape(phone)+`, (SELECT address_id FROM organization.addresses WHERE address_status_id = 1 AND `+addressQuery+` ), `+SqlString.escape(contractID)+`)`

                        db.query(insertQuery, (err1, data1) => {
                            if(err1){
                                res.json({
                                    success: false,
                                    msg: "An error occurred while inserting a new technician to the selected contract - " + err1,
                                })
                            } else {
                                ActionTracker.trackAction(
                                  "Inserted new technician and details.",
                                  updateQuery,
                                  "customers.external_technicians",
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
            })
        })
    }

    getShippingAddresses(app,db){
        app.get("/getShippingAddresses", (req,res) => {
            let selectQuery = "SELECT json_agg(ad) AS addresses FROM (SELECT address_id AS id, CONCAT(suite, ', ',street_1, ', ',street_2, ', ',city, ' ',state_province, ' ',country, ' ',postal_code) "+
            "AS name FROM organization.addresses WHERE address_status_id = 1 AND address_type_id=2) ad"

            db.query(selectQuery, (err,data) => {
                if (err){
                    res.json({
                        success: false,
                        msg: "An error occurred while querying addresses - " + err,
                    })
                } else {
                    res.json({
                        success: true,
                        addresses: data.rows[0].addresses,
                    })
                }
            })
        })
    }

    getTechnicians(app,db){
        app.post("/getTechnicians", (req,res) => {
            db.query(
                "SELECT *, (SELECT json_agg(p) FROM (SELECT web_permission_id as id, permission_name as name FROM web_backend.user_permissions JOIN web_backend.web_permissions ON web_permission_id = permission_id WHERE web_user_id = id) p) as permissions FROM web_backend.web_users WHERE id = '" +
                  req.session.userID +
                  "' LIMIT 1",
                (err, data) => {
                  if (data && data.rowCount === 1) {
                    if (
                      data.rows[0].permissions.some((p) => p.name === "admin") ||
                      data.rows[0].permissions.some(
                        (p) => p.name === "Sales"
                      ) ||
                      data.rows[0].permissions.some(
                        (p) => p.name === "Senior-Manager"
                      )
                    ) {
                        let contractID = req.body.contractID
                        let selectQuery = `SELECT json_agg(T) AS technicians FROM (SELECT technician_id AS id, CONCAT(first_name, ' ', last_name) AS name, title AS title, email AS email, phone AS phone, 
                        (SELECT row_to_json(sA) AS "shippingAddress" FROM (SELECT CONCAT(suite, ', ',street_1, ', ',street_2, ', ',city, ' ',state_province, ' ',country, ' ',postal_code) AS name, 
                        address_id AS id FROM organization.addresses WHERE address_id = et.address_id) sA) 
                        FROM customers.external_technicians et WHERE contract_id=`+
                        SqlString.escape(contractID)+`) T`

                        db.query(selectQuery, (err1, data1) => {
                            if (err){
                                res.json({
                                    success: false,
                                    msg: "An error occurred while querying the technicians for the currently selected contract - " + err1,
                                })
                            } else if (data1.rowCount === 0){
                                res.json({
                                    success: false,
                                    msg: "There are no listed technicians for the currently selected contract.",
                                })
                            } else {
                                res.json({
                                    success: true,
                                    technicians: data1.rows[0].technicians,
                                })
                            }
                        })
                    }
                } else {
                    res.json({
                        success: false,
                        msg: "You do not have permission to access this list of technicians.",
                    })
                }
            })
        })
    }

    submitCPMUpdate(app,db){
        app.post("/submitCPMUpdate", (req, res) => {
            db.query(
                "SELECT *, (SELECT json_agg(p) FROM (SELECT web_permission_id as id, permission_name as name FROM web_backend.user_permissions JOIN web_backend.web_permissions ON web_permission_id = permission_id WHERE web_user_id = id) p) as permissions FROM web_backend.web_users WHERE id = '" +
                  req.session.userID +
                  "' LIMIT 1",
                (err, data) => {
                  if (data && data.rowCount === 1) {
                    if (
                      data.rows[0].permissions.some((p) => p.name === "admin") ||
                      data.rows[0].permissions.some(
                        (p) => p.name === "Sales"
                      ) ||
                      data.rows[0].permissions.some(
                        (p) => p.name === "Senior-Manager"
                      )
                    ) {
                        let ActionTracker = new Atrack()
                        let newCPM = req.body.newCPM
                        let firstName = newCPM.split(" ")[0]
                        let lastName = newCPM.split(" ")[1]
                        let contractID = req.body.contractID
                        
                        let updateQuery = "UPDATE customers.bid_and_contracts SET primary_contact_id=(SELECT employee_id FROM organization.employees WHERE first_name ILIKE '"+
                        firstName+"' AND last_name ILIKE '"+lastName+"') WHERE contract_id=" + SqlString.escape(contractID)

                        db.query(updateQuery, (err1,data1) => {
                            if (err1){
                                res.json({
                                    success: false,
                                    msg: "An error occurred while updating the CPM for the selected contract - " + err1,
                                })
                            } else {
                                ActionTracker.trackAction(
                                  "Updated CPM contact for the selected contract",
                                  updateQuery,
                                  "customers.bid_and_contracts",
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
            })
        })
    }

    getSalesStaff(app,db){
        app.get("/getSalesStaff", (req, res) => {
            let selectQuery = `SELECT json_agg(salesStaff) AS "salesStaff" FROM (SELECT employee_id AS id, CONCAT(first_name, ' ', last_name) AS name FROM organization.employees WHERE department_id=8) salesStaff`

            db.query(selectQuery, (err, data) => {
                if (err) {
                    res.json({
                        success: false,
                        msg: "An error occurred while querying the Sales staff contact information - " + err,
                    })
                } else {
                    res.json({
                        success: true,
                        salesStaff: data.rows[0].salesStaff,
                    })
                }
            })
        })
    }
}
module.exports = PortalManagementRouter;