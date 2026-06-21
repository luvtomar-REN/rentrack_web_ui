const e = require("express");
const SqlString = require("sqlstring");
const Atrack = require("../common/ActionTracker");
const ActionTracker = new Atrack();

class VendorRouter {
  constructor(app, db) {
    this.getVendors(app, db);
    this.addVendor(app, db);
    this.getVendorTypes(app, db);
    this.updateVendorDetails(app, db);
    this.deleteVendor(app, db);
    this.deleteVendorContact(app, db);
    this.removeVendorContactAsPrimary(app, db);
    this.makeVendorContactAsPrimary(app, db);
    this.submitChangesToVendorContact(app, db);
    this.addContactToVendor(app, db);
    this.submitNewAddress(app, db);
    this.submitNewVendorType(app, db);
    this.submitVendorChanges(app, db);
    this.getSubCoVendors(app,db);
    this.submitSubCoSKU(app,db);
  }

  submitSubCoSKU(app,db){
    app.post("/submitSubCoSKU", (req, res) => {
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

                let clei = ""
                if (req.body.clei){
                  clei = req.body.clei
                }
                let sku = req.body.sku
                let tat = req.body.tat
                let price = req.body.price
                let currency = req.body.currency
                let hardwareRevision = req.body.hardwareRevision
                let softwareRevision = req.body.softwareRevision
                let overnightShippingCost
                if (req.body.overnightShippingCost){
                  overnightShippingCost = req.body.overnightShippingCost
                }
                let isCalendarDays
                if (req.body.isCalendarDays){
                  isCalendarDays = req.body.isCalendarDays
                }
                let includesHolidays
                if (req.body.includesHolidays){
                  includesHolidays = req.body.includesHolidays
                }
                let vendorID = req.body.vendorID

                let insertRevisionQuery = `INSERT INTO products_and_inventory.product_revisions (product_id, hardware_revision, software_revision) VALUES (
                  (SELECT product_id FROM products_and_inventory.products WHERE stock_keeping_unit = `+SqlString.escape(sku)+`), 
                  `+SqlString.escape(hardwareRevision)+`, `+SqlString.escape(softwareRevision)+`
                ) RETURNING revision_id`

                db.query(insertRevisionQuery, (err1,data1) => {
                  if (err1){
                    res.json({
                      success: false,
                      msg: "An error occurred while inserting the new SubCo product revision - " + err1,
                    })
                  } else {
                    let ActionTracker = new Atrack();
                    let actionID = ActionTracker.trackAction(
                      "Submitted New Product Revision From the Vendors Subco Interface",
                      insertRevisionQuery,
                      "products_and_inventory.product_revisions",
                      req.session.employeeID,
                      req.session.permissions
                    );
                    let revisionID = data1.rows[0].revision_id

                    let insertSubCoPricingQuery = `INSERT INTO purchasing.subco_pricing (
                      subco_vendor_id, product_revision_id, job_type_id, currency_type_id, price, tat`+(isCalendarDays?", is_calendar_days":"")+(includesHolidays?", includes_holidays":"")+`
                    ) VALUES (
                      `+SqlString.escape(vendorID)+`, `+SqlString.escape(revisionID)+`, (SELECT job_type_id FROM customers.job_types WHERE job_type = 'SubCo'), 
                      (SELECT currency_type_id FROM purchasing.currency_type WHERE currency_name = `+SqlString.escape(currency)+`), `+SqlString.escape(price)+`, 
                      `+SqlString.escape(tat)+(isCalendarDays?(", "+isCalendarDays.toString()):"")+(includesHolidays?(", "+includesHolidays.toString()):"")+`
                    )`

                    console.log(insertSubCoPricingQuery)
                    db.query(insertSubCoPricingQuery, (err2,data2) => {
                      if (err2) {
                        res.json({
                          success: false,
                          msg: "An error occurred while inserting the new SubCo price - " + err2,
                        })
                      } else {
                        let ActionTracker = new Atrack();
                        let actionID = ActionTracker.trackAction(
                          "Submitted New SubCo Price From the Vendors Interface",
                          insertSubCoPricingQuery,
                          "purchasing.currency_type",
                          req.session.employeeID,
                          req.session.permissions
                        );
                        if (overnightShippingCost){
                          let insertProductVendorDetails = `INSERT INTO purchasing.product_vendor_details (
                            revision_id, vendor_id, is_primary_vendor, vendor_sku, cost_per_unit, quantity_per_unit, currency_type_id, shipping_cost
                          ) VALUES (
                            `+SqlString.escape(revisionID)+`, `+SqlString.escape(vendorID)+`, true, `+SqlString.escape(sku)+`, `+SqlString.escape(price)+`, 1, 
                            (SELECT currency_type_id FROM purchasing.currency_type WHERE currency_name = `+SqlString.escape(currency)+`), `+SqlString.escape(overnightShippingCost)+` 
                          )`

                          db.query(insertProductVendorDetails, (err3,data3) => {
                            if (err3){
                              res.json({
                                success: false,
                                msg: "An error occurred while inserting the new product vendor details of type SubCo from the Vendors interface - " + err3,
                              })
                            } else {
                              let ActionTracker = new Atrack();
                              let actionID = ActionTracker.trackAction(
                                "Submitted SubCo Product Vendor Details from the Vendors Interface.",
                                insertProductVendorDetails,
                                "purchasing.product_vendor_details",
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
                            success: true,
                          })
                        }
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
        })
      }
    })
  }

  getSubCoVendors(app,db){
    app.get("/getSubCoVendors", (req,res) => {
      let selectQuery = `SELECT json_agg(sCV) AS "subCoVendors" FROM 
      (SELECT vendor_name AS name FROM purchasing.vendors WHERE vendor_type_id = (SELECT vendor_type_id FROM purchasing.vendor_types WHERE vendor_type_name='SubCo')) sCV`

      db.query(selectQuery,(err,data) => {
        if (err){
          res.json({
            success: false,
            msg: "An error occurred while querying all of the SubCo vendors - " + err,
          })
        } else {
          res.json({
            success: true,
            subCoVendors: data.rows[0].subCoVendors,
          })
        }
      })
    })
  }

  getVendorTypes(app, db) {
    app.get("/getVendorTypes", (req, res) => {
      db.query(
        "SELECT vendor_type_id as id, vendor_type_name as name FROM purchasing.vendor_types",
        (err, data) => {
          if (err) {
            console.log(err);
            res.json({
              success: false,
              msg: "An error occured while querying Lobs.",
            });
          } else if (data.rowCount > 0) {
            let vendorTypes = [];
            data.rows.forEach((row) => {
              vendorTypes.push(row.name);
            });
            res.json({ success: true, vendorTypes: vendorTypes });
          } else {
            res.json({
              success: false,
              msg: "No Vendor types found.",
            });
          }
        }
      );
    });
  }

  updateVendorDetails(app, db) {
    app.post("/updateVendorDetails", (req, res) => {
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
                let oldVendorName = req.body.oldVendorName;
                let oldVendorType = req.body.oldVendorType;
                let oldZipPostal = req.body.oldAddress.split(" ").slice(-1)[0];
                let oldAddressID;
                let oldVendorTypeID;

                let vendorName = req.body.vendorName;
                let contactEmail = req.body.contactEmail;
                let contactNumber = req.body.contactNumber;
                let zipPostal = req.body.address.split(" ").slice(-1)[0];
                let vendorType = req.body.vendorType;
                let vendorTypeID;
                let addressID;
                db.query(
                  "SELECT address_id FROM organization.addresses WHERE address_status_id = 1 AND address_type_id=4 AND postal_code = '" +
                    zipPostal +
                    "'",
                  (err1, data1) => {
                    addressID = data1.rows[0].address_id;
                    db.query(
                      "SELECT vendor_type_id FROM purchasing.vendor_types WHERE vendor_type_name = '" +
                        vendorType +
                        "'",
                      (err2, data2) => {
                        vendorTypeID = data2.rows[0].vendor_type_id;
                        db.query(
                          "SELECT address_id FROM organization.addresses WHERE address_status_id = 1 AND address_type_id=4 AND postal_code = '" +
                            oldZipPostal +
                            "'",
                          (err4, data4) => {
                            oldAddressID = data4.rows[0].address_id;
                            db.query(
                              "SELECT vendor_type_id FROM purchasing.vendor_types WHERE vendor_type_name = '" +
                                oldVendorType +
                                "'",
                              (err5, data5) => {
                                oldVendorTypeID = data5.rows[0].vendor_type_id;
                                let updateQuery =
                                  "UPDATE purchasing.vendors SET" +
                                  " vendor_name='" +
                                  vendorName +
                                  "', contact_email='" +
                                  contactEmail +
                                  "', contact_phone='" +
                                  contactNumber +
                                  "', vendor_type_id=" +
                                  vendorTypeID +
                                  ", address_id=" +
                                  addressID +
                                  " WHERE vendor_name='" +
                                  oldVendorName +
                                  "' RETURNING vendor_id";
                                db.query(updateQuery, (err3, data3) => {
                                  if (err3) {
                                    res.json({
                                      success: false,
                                      msg:
                                        "An error occured while inserting: " +
                                        err3,
                                    });
                                  } else if (data3 && data3.rowCount > 0) {
                                    ActionTracker.trackAction(
                                      "Updated Vendor",
                                      updateQuery,
                                      "purchasing.vendors",
                                      req.session.employeeID,
                                      req.session.permissions
                                    );
                                    res.json({
                                      success: true,
                                      venID: data3.rows[0].vendor_id,
                                    });
                                  }
                                });
                              }
                            );
                          }
                        );
                      }
                    );
                  }
                );
              } else {
                res.json({
                  success: false,
                  msg: "You do not have permission to do this.",
                });
              }
            }
          }
        );
      } else {
        res.json({ success: false, msg: "You must be logged in to do this." });
      }
    });
  }
  addVendor(app, db) {
    app.post("/addVendor", (req, res) => {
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
                let vendorName = req.body.vendorName;
                let contactName = req.body.contactName;
                let contactEmail = req.body.contactEmail;
                let contactNumber = req.body.contactNumber;
                let zipPostal = req.body.address.split(" ").slice(-1)[0];
                let vendorType = req.body.vendorType;

                let insertVendorQuery =
                  "INSERT INTO purchasing.vendors (vendor_name, address_id, vendor_type_id) VALUES (" +
                  SqlString.escape(vendorName) +
                  ", (SELECT address_id FROM organization.addresses WHERE address_status_id = 1 AND address_type_id=4 AND postal_code=" +
                  SqlString.escape(zipPostal) +
                  "), (SELECT vendor_type_id FROM purchasing.vendor_types WHERE vendor_type_name=" +
                  SqlString.escape(vendorType) +
                  ")) RETURNING vendor_id";
                db.query(insertVendorQuery, (err, data) => {
                  if (err) {
                    res.json({
                      success: false,
                      msg:
                        "An error occured while inserting the new vendor: " +
                        err,
                    });
                  } else if (data && data.rowCount > 0) {
                    ActionTracker.trackAction(
                      "Added New Vendor",
                      insertVendorQuery,
                      "purchasing.vendors",
                      req.session.employeeID,
                      req.session.permissions
                    );
                    let newVendorID = data.rows[0].vendor_id;
                    let insertVendorContactQuery =
                      "INSERT INTO purchasing.vendor_contacts (vendor_id, name, email, phone, is_primary_contact, address_id) VALUES (" +
                      newVendorID.toString() +
                      ", " +
                      SqlString.escape(contactName) +
                      ", " +
                      SqlString.escape(contactEmail) +
                      ", " +
                      SqlString.escape(contactNumber) +
                      ", TRUE," +
                      " (SELECT vendor_type_id FROM purchasing.vendor_types WHERE vendor_type_name=" +
                      SqlString.escape(vendorType) +
                      "))";

                    db.query(insertVendorContactQuery, (err1, data1) => {
                      if (err) {
                        res.json({
                          success: false,
                          msg:
                            "An error occured while inserting the new vendor: " +
                            err,
                        });
                      } else if (data && data.rowCount > 0) {
                        ActionTracker.trackAction(
                          "Added Primary Contact For New Vendor",
                          insertVendorContactQuery,
                          "purchasing.vendor_contacts",
                          req.session.employeeID,
                          req.session.permissions
                        );
                        res.json({
                          success: true,
                        });
                      }
                    });
                  }
                });
              }
            }
          }
        );
      } else {
        res.json({ success: false, msg: "You must be logged in to do this." });
      }
    });
  }

  getVendors(app, db) {
    app.post("/getVendors", (req, res) => {
      let pageIndex = 0;
      if (!isNaN(req.body.pageIndex)) {
        pageIndex = req.body.pageIndex;
      }
      let pageSize = 10;
      if (!isNaN(req.body.pageSize)) {
        pageSize = req.body.pageSize;
      }
      let nameFilter = "";
      if (req.body.nameFilter) {
        nameFilter = req.body.nameFilter;
      }
      let vendorTypeFilter = "";
      if (req.body.vendorTypeFilter) {
        vendorTypeFilter = req.body.vendorTypeFilter;
      }

      let query = "SELECT json_agg(vend) as vendors, (SELECT COUNT(*) FROM purchasing.vendors WHERE vendor_name ilike '%" +
      nameFilter +
      "%' AND vendor_type_id IN (SELECT vendor_type_id FROM purchasing.vendor_types WHERE vendor_type_name ILIKE '%"+vendorTypeFilter+"%')) as total FROM (" +
      `SELECT vendor_name as name, vendor_id as id, default_shipping_cost as "defaultShippingCost", `+
      "(SELECT row_to_json(a) FROM (SELECT address_id as id, CONCAT(suite, ' ', street_1, ' ', street_2, ' ', city, ' ', state_province, ' ', country, ' ', postal_code)" +
      " as name FROM organization.addresses WHERE addresses.address_status_id = 1 AND addresses.address_id = vendors.address_id AND address_type_id=4) a) as address," +

      ` (SELECT json_agg(sCP) AS "subCoPricing" FROM (SELECT (SELECT stock_keeping_unit AS sku FROM products_and_inventory.products WHERE product_id = (SELECT product_id FROM products_and_inventory.product_revisions WHERE revision_id = sp.product_revision_id)),
      (SELECT currency_name AS "currencyName" FROM purchasing.currency_type WHERE currency_type_id = sp.currency_type_id), price FROM purchasing.subco_pricing sp ) sCP), ` +

      " (SELECT json_agg(cont) FROM (SELECT row_to_json(c) as contact FROM (SELECT name as name, email as email, phone as phone, is_primary_contact as isprimarycontact," +
      " (SELECT row_to_json(d) FROM (SELECT address_id as id, CONCAT(suite, ' ', street_1, ' ', street_2, ' ', city, ' ', state_province, ' ', country, ' ', postal_code) as name," +
      " * FROM organization.addresses WHERE address_status_id = 1 AND address_id = vendor_contacts.address_id AND address_type_id=4) d) as address FROM purchasing.vendor_contacts ORDER BY is_primary_contact DESC, name ASC) c) cont) as contacts," +
      " (SELECT row_to_json(t) FROM" +
      " (SELECT vendor_type_id as id, vendor_type_name as name FROM purchasing.vendor_types WHERE vendors.vendor_type_id = vendor_types.vendor_type_id) t ) as vendor_type" +
      " FROM purchasing.vendors WHERE vendor_name ilike '%" +
      nameFilter +
      "%' AND vendor_type_id IN (SELECT vendor_type_id FROM purchasing.vendor_types WHERE vendor_type_name ILIKE '%"+vendorTypeFilter+"%') ORDER BY vendor_id LIMIT " +
      pageSize +
      " offset " +
      pageSize * pageIndex +
      ") vend"

      db.query(
        query,
        (err, data) => {
          if (err) {
            console.log(err);
            res.json({
              success: false,
              msg: "An error occured while querying vendors: " + err,
            });
          } else if (data.rowCount === 1) {
            res.json({
              success: true,
              vendors: data.rows[0].vendors,
              total: data.rows[0].total,
            });
          } else {
            res.json({
              success: false,
              msg: "No vendors found.",
            });
          }
        }
      );
    });
  }

  deleteVendorContact(app, db) {
    app.post("/deleteVendorContact", (req, res) => {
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
                let vendorID = req.body.vendorID;
                let vendorContactName = req.body.vendorContactName;

                let deleteQuery =
                  "DELETE FROM purchasing.vendor_contacts WHERE vendor_id=" +
                  vendorID.toString() +
                  " AND name=" +
                  SqlString.escape(vendorContactName);

                db.query(deleteQuery, (err, data) => {
                  if (err) {
                    res.json({
                      success: false,
                      msg: "An error occured while inserting: " + err,
                    });
                  } else {
                    ActionTracker.trackAction(
                      "Deleted Vendor Contact",
                      deleteQuery,
                      "purchasing.vendor_contacts",
                      req.session.employeeID,
                      req.session.permissions
                    );
                    res.json({
                      success: true,
                    });
                  }
                });
              }
            }
          }
        );
      }
    });
  }

  deleteVendor(app, db) {
    app.post("/deleteVendor", (req, res) => {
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
                let vendorID = req.body.vendorID;

                let deleteQuery =
                  "DELETE FROM purchasing.vendors WHERE vendor_id=" +
                  vendorID.toString();

                db.query(deleteQuery, (err, data) => {
                  if (err) {
                    res.json({
                      success: false,
                      msg: "An error occured while inserting: " + err,
                    });
                  } else if (data && data.rowCount > 0) {
                    ActionTracker.trackAction(
                      "Deleted Vendor",
                      deleteQuery,
                      "purchasing.vendors",
                      req.session.employeeID,
                      req.session.permissions
                    );
                    res.json({
                      success: true,
                    });
                  }
                });
              }
            }
          }
        );
      }
    });
  }

  removeVendorContactAsPrimary(app, db) {
    app.post("/removeVendorContactAsPrimary", (req, res) => {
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
                let vendorID = req.body.vendorID;
                let contactName = req.body.contactName;

                let updateQuery =
                  "UPDATE purchasing.vendor_contacts SET is_primary_contact=FALSE WHERE vendor_id=" +
                  vendorID.toString() +
                  " AND name=" +
                  SqlString.escape(contactName);

                db.query(updateQuery, (err, data) => {
                  if (err) {
                    res.json({
                      success: false,
                      msg: "An error occured while inserting: " + err,
                    });
                  } else if (data && data.rowCount > 0) {
                    ActionTracker.trackAction(
                      "Removed Primary Vendor Contact as Primary Contact",
                      updateQuery,
                      "purchasing.vendor_contacts",
                      req.session.employeeID,
                      req.session.permissions
                    );
                    res.json({
                      success: true,
                    });
                  }
                });
              }
            }
          }
        );
      }
    });
  }

  makeVendorContactAsPrimary(app, db) {
    app.post("/makeVendorContactAsPrimary", (req, res) => {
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
                let vendorID = req.body.vendorID;
                let contactName = req.body.contactName;
                let currentPrimaryContactName =
                  req.body.currentPrimaryContactName;

                if (currentPrimaryContactName) {
                  let removePrimaryQuery =
                    "UPDATE purchasing.vendor_contacts SET is_primary_contact=FALSE WHERE vendor_id=" +
                    vendorID.toString() +
                    " AND name=" +
                    SqlString.escape(currentPrimaryContactName) +
                    " RETURNING name";
                  db.query(removePrimaryQuery, (err, data) => {
                    if (err) {
                      res.json({
                        success: false,
                        msg: "An error occured while inserting: " + err,
                      });
                    } else if (data && data.rowCount > 0) {
                      ActionTracker.trackAction(
                        "Removed Vendor Contact as Primary Contact",
                        removePrimaryQuery,
                        "purchasing.vendor_contacts",
                        req.session.employeeID,
                        req.session.permissions
                      );
                      let formerPrimaryContactName = data.rows[0].name;
                      let newPrimaryQuery =
                        "UPDATE purchasing.vendor_contacts SET is_primary_contact=TRUE WHERE vendor_id=" +
                        vendorID.toString() +
                        " AND name=" +
                        SqlString.escape(contactName) +
                        " RETURNING name";
                      db.query(newPrimaryQuery, (err1, data1) => {
                        if (err1) {
                          res.json({
                            success: false,
                            msg: "An error occured while inserting: " + err,
                          });
                        } else if (data1 && data1.rowCount > 0) {
                          ActionTracker.trackAction(
                            "Set Vendor Contact as Primary Contact",
                            newPrimaryQuery,
                            "purchasing.vendor_contacts",
                            req.session.employeeID,
                            req.session.permissions
                          );
                          res.json({
                            success: true,
                            formerPrimaryContactName: formerPrimaryContactName,
                            newPrimaryContactName: data1.rows[0].name,
                          });
                        }
                      });
                    }
                  });
                } else {
                  let updateQuery =
                    "UPDATE purchasing.vendor_contacts SET is_primary_contact=TRUE WHERE vendor_id=" +
                    vendorID.toString() +
                    " AND name=" +
                    SqlString.escape(contactName);

                  db.query(updateQuery, (err, data) => {
                    if (err) {
                      res.json({
                        success: false,
                        msg: "An error occured while inserting: " + err,
                      });
                    } else if (data && data.rowCount > 0) {
                      ActionTracker.trackAction(
                        "Set Vendor Contact as Primary Contact",
                        updateQuery,
                        "purchasing.vendor_contacts",
                        req.session.employeeID,
                        req.session.permissions
                      );
                      res.json({
                        success: true,
                      });
                    }
                  });
                }
              }
            }
          }
        );
      }
    });
  }

  submitChangesToVendorContact(app, db) {
    app.post("/submitChangesToVendorContact", (req, res) => {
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
                let contactName = req.body.selectedVendorContactName;
                let address = req.body.selectedVendorContactAddress
                  .replace("  ", " ")
                  .split(" ");
                let email = req.body.selectedVendorContactEmail;
                let number = req.body.selectedVendorContactNumber;
                let vendorID = req.body.selectedVendorID;

                let postal_code = address[address.length - 1];

                let updateQuery =
                  "UPDATE purchasing.vendor_contacts SET address_id=(SELECT address_id FROM organization.addresses WHERE address_status_id = 1 AND address_type_id=4 AND" +
                  " postal_code = " +
                  SqlString.escape(postal_code) +
                  "), email = " +
                  SqlString.escape(email) +
                  ", phone = " +
                  SqlString.escape(number) +
                  " WHERE vendor_id=" +
                  vendorID.toString() +
                  " AND name=" +
                  SqlString.escape(contactName);

                db.query(updateQuery, (err, data) => {
                  if (err) {
                    res.json({
                      success: false,
                      msg:
                        "An error occured while updating the vendor contact information: " +
                        err,
                    });
                  } else if (data && data.rowCount > 0) {
                    ActionTracker.trackAction(
                      "Updated Vendor Contact Information",
                      updateQuery,
                      "purchasing.vendor_contacts",
                      req.session.employeeID,
                      req.session.permissions
                    );
                    res.json({
                      success: true,
                    });
                  }
                });
              }
            }
          }
        );
      }
    });
  }

  addContactToVendor(app, db) {
    app.post("/addContactToVendor", (req, res) => {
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
                let vendorID = req.body.selectedVendorID;
                let name = req.body.newVendorContactName;
                let email = req.body.newVendorContactEmail;
                let number = req.body.newVendorContactNumber;
                let address = req.body.newVendorContactAddress
                  .replace("  ", " ")
                  .split(" ");
                let status = req.body.newVendorContactStatus ? "TRUE" : "FALSE";

                let postal_code = address[address.length - 1];

                let insertQuery =
                  "INSERT INTO purchasing.vendor_contacts VALUES (" +
                  vendorID.toString() +
                  ", " +
                  SqlString.escape(name) +
                  ", " +
                  SqlString.escape(email) +
                  ", " +
                  SqlString.escape(number) +
                  ", " +
                  status +
                  "," +
                  " (SELECT address_id FROM organization.addresses WHERE address_status_id = 1 AND address_type_id=4 AND postal_code = " +
                  SqlString.escape(postal_code) +
                  "))";
                db.query(insertQuery, (err, data) => {
                  if (err) {
                    res.json({
                      success: false,
                      msg:
                        "An error occured while updating the vendor contact information: " +
                        err,
                    });
                  } else if (data && data.rowCount > 0) {
                    ActionTracker.trackAction(
                      "Added New Vendor Contact",
                      insertQuery,
                      "purchasing.vendor_contacts",
                      req.session.employeeID,
                      req.session.permissions
                    );
                    res.json({
                      success: true,
                    });
                  }
                });
              }
            }
          }
        );
      }
    });
  }

  submitNewAddress(app, db) {
    app.post("/submitNewAddress", (req, res) => {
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
                let address1 = req.body.address1;
                let address2 = req.body.address2;
                let suite = req.body.suite;
                let city = req.body.city;
                let stateProvince = req.body.stateProvince;
                let postal = req.body.postal;
                let country = req.body.country;
                let vendorName = req.body.vendorName;

                let insertQuery =
                  "INSERT INTO organization.addresses (suite, street_1, street_2, city, state_province, country, postal_code, entity_id, address_type_id, address_status_id) VALUES ("+
                  SqlString.escape(suite) +
                  ", " +
                  SqlString.escape(address1) +
                  ", " +
                  SqlString.escape(address2) +
                  ", " +
                  SqlString.escape(city) +
                  ", " +
                  SqlString.escape(stateProvince) +
                  ", " +
                  SqlString.escape(country) +
                  ", " +
                  SqlString.escape(postal) +
                  ", (SELECT vendor_id FROM purchasing.vendors WHERE vendor_name=" +
                  SqlString.escape(vendorName)+
                  ", 4, 1)";
                db.query(insertQuery, (err, data) => {
                  if (err) {
                    res.json({
                      success: false,
                      msg:
                        "An error occured while inserting the new address: " +
                        err,
                    });
                  } else if (data && data.rowCount > 0) {
                    ActionTracker.trackAction(
                      "Added A New Address",
                      insertQuery,
                      "organization.addresses",
                      req.session.employeeID,
                      req.session.permissions
                    );
                    res.json({
                      success: true,
                    });
                  }
                });
              }
            }
          }
        );
      }
    });
  }

  submitNewVendorType(app, db) {
    app.post("/submitNewVendorType", (req, res) => {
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
                let type = req.body.vendorType;

                let insertQuery =
                  "INSERT INTO purchasing.vendor_types VALUES (" +
                  SqlString.escape(type) +
                  ")";
                db.query(insertQuery, (err, data) => {
                  if (err) {
                    res.json({
                      success: false,
                      msg:
                        "An error occured while inserting the new vendor type: " +
                        err,
                    });
                  } else if (data && data.rowCount > 0) {
                    ActionTracker.trackAction(
                      "Added A New Vendor Type",
                      insertQuery,
                      "purchasing.vendor_types",
                      req.session.employeeID,
                      req.session.permissions
                    );
                    res.json({
                      success: true,
                    });
                  }
                });
              }
            }
          }
        );
      }
    });
  }

  submitVendorChanges(app, db) {
    app.post("/submitVendorChanges", (req, res) => {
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
                let type = req.body.vendorType;
                let address = req.body.address.replace("  ", " ").split(" ");
                let postal_code = address[address.length - 1];

                let updateQuery =
                  "UPDATE purchasing.vendors SET vendor_type_id=(SELECT vendor_type_id FROM purchasing.vendor_types WHERE vendor_type_name=" +
                  SqlString.escape(type) +
                  "), address_id=(SELECT address_id FROM organization.addresses WHERE address_status_id = 1 AND address_type_id=4 AND postal_code=" +
                  SqlString.escape(postal_code) +
                  ")";

                db.query(updateQuery, (err, data) => {
                  if (err) {
                    res.json({
                      success: false,
                      msg: "An error occured while updating the vendor: " + err,
                    });
                  } else if (data && data.rowCount > 0) {
                    ActionTracker.trackAction(
                      "Updated Vendor Details",
                      updateQuery,
                      "purchasing.vendor_types",
                      req.session.employeeID,
                      req.session.permissions
                    );
                    res.json({
                      success: true,
                    });
                  }
                });
              }
            }
          }
        );
      }
    });
  }
}

module.exports = VendorRouter;
