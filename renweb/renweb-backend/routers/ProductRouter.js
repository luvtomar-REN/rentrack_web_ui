const e = require("express");
const { resolveContent } = require("nodemailer/lib/shared");
const SqlString = require("sqlstring");
const Atrack = require("../common/ActionTracker");
const ActionTracker = new Atrack();

class ProductRouter {
  constructor(app, db) {
    this.getProducts(app, db);
    this.getProductTypes(app, db);
    this.getLocations(app, db);
    this.getLobs(app, db);
    this.getEnabledStatuses(app, db);
    this.saveRevision(app, db);
    this.saveStandard(app, db);
    this.getVendorProduct(app, db);
    this.addPlatform(app, db);
    this.getPlatforms(app, db);
    this.getOEMs(app, db);
    this.addProduct(app, db);
    this.getRevisions(app, db);
    this.getStandard(app, db);
    this.getEnabledLocations(app, db);
    this.getAllWarehouses(app, db);
  }

  getAllWarehouses(app, db) {
    app.get("/getAllWarehouses", (req, res) => {
      db.query(
        "SELECT json_agg(p) as warehouses FROM (SELECT wh_id as id, wh_name as name FROM products_and_inventory.warehouses) p",
        (err, data) => {
          if (err) {
            res.json({
              success: false,
              msg: "An error occurred while querying platforms: " + err,
            });
            return;
          }
          res.json({ success: true, warehouses: data.rows[0].warehouses });
        }
      );
    });
  }

  addProduct(app, db) {
    app.post("/saveProduct", (req, res) => {
      if (
        req.session.permissions.some(
          (p) =>
            p.name === "Order-Entry" ||
            p.name === "Senior-Manager" ||
            p.name === "admin"
        )
      ) {
        db.query(
          "SELECT * FROM products_and_inventory.products WHERE stock_keeping_unit = " +
            SqlString.escape(req.body.requiredFields.sku) +
            ";",
          (err, data) => {
            if (err) {
              console.log(err);
              res.json({
                success: false,
                msg: "An error occurred while querying the products: " + err,
              });
              return;
            } else if (
              data.rowCount >= 1 &&
              req.body.requiredFields.originalSKU.id === -1
            ) {
              res.json({
                success: false,
                msg:
                  "This SKU already exists, if you would like to udpate it instead, please select it from the dropdown.",
              });
              return;
            }

            if (req.body.requiredFields.originalSKU.id === -1) {
              //create
              let promises = [];
              let success = false;

              if (
                !req.body.requiredFields.length ||
                isNaN(req.body.requiredFields.length)
              ) {
                req.body.requiredFields.length = null;
                console.log("length: " + req.body.requiredFields.length);
              }

              if (
                !req.body.requiredFields.height ||
                isNaN(req.body.requiredFields.height)
              ) {
                req.body.requiredFields.height = null;
                console.log("height: " + req.body.requiredFields.height);
              }

              if (
                !req.body.requiredFields.width ||
                isNaN(req.body.requiredFields.width)
              ) {
                req.body.requiredFields.width = null;
                console.log("width: " + req.body.requiredFields.width);
              }
              if (
                !req.body.requiredFields.weight ||
                isNaN(req.body.requiredFields.weight)
              ) {
                req.body.requiredFields.weight = null;
                console.log("weight: " + req.body.requiredFields.weight);
              }
              if (
                !req.body.requiredFields.oem ||
                isNaN(req.body.requiredFields.oem)
              ) {
                req.body.requiredFields.oem = "";
                console.log("oem: " + req.body.requiredFields.oem);
              }
              
              let insertQuery =
                "INSERT INTO products_and_inventory.products( " +
                "description, upc_code, image, stock_keeping_unit, line_of_business_id, clei7,"+(req.body.requiredFields.type?" product_type_id,":"")+" platform_id, length, width, height, weight"+
                (req.body.requiredFields.specialInstructions!==""?", special_instructions":"")+
                (req.body.requiredFields.maxNoOfRepairs!==""?", max_no_of_repairs":"")+
                (req.body.requiredFields.oem!==""?", oem_id":"")+
                (req.body.requiredFields.nsn!==""?", nsn":"")+") " +
                " VALUES (" +
                SqlString.escape(req.body.requiredFields.description) +
                ", " +
                SqlString.escape(req.body.requiredFields.upc) +
                ", null, " +
                SqlString.escape(req.body.requiredFields.sku) +
                ", " +
                SqlString.escape(req.body.requiredFields.lob.id) +
                ", " +
                SqlString.escape(req.body.requiredFields.clei7) +
                ", " +
                (req.body.requiredFields.type?
                  (SqlString.escape(req.body.requiredFields.type.id) +", ")
                  :""
                ) +
                SqlString.escape(req.body.requiredFields.platform.id) +
                ", " +
                SqlString.escape(req.body.requiredFields.length) +
                ", " +
                SqlString.escape(req.body.requiredFields.width) +
                ", " +
                SqlString.escape(req.body.requiredFields.height) +
                ", " +
                SqlString.escape(req.body.requiredFields.weight) +
                (req.body.requiredFields.specialInstructions!==""?(", "+ SqlString.escape(req.body.requiredFields.specialInstructions)):"")+
                (req.body.requiredFields.maxNoOfRepairs!==""?(", "+ SqlString.escape(req.body.requiredFields.maxNoOfRepairs)):"")+
                (req.body.requiredFields.oem!==""?(", (SELECT oem_id FROM products_and_inventory.original_manufactures WHERE UPPER(company_name) = UPPER("+ SqlString.escape(req.body.requiredFields.oem) +") )"):"")+
                (req.body.requiredFields.nsn!==""?(", "+ SqlString.escape(req.body.requiredFields.nsn)):"")+
                ") RETURNING product_id;";
              promises.push(
                db.query(insertQuery, (err, data) => {
                  if (err) {
                    res.json({
                      success: false,
                      msg: "An error occurred while inserting product: " + err,
                    });
                  } else if (data) {
                    let actionID = ActionTracker.trackAction(
                      "Inserted a product",
                      insertQuery,
                      "products_and_inventory.products",
                      req.session.employeeID,
                      req.session.permissions
                    );

                    ActionTracker.insertProductHistoricalRecord(
                      req.body.requiredFields,
                      actionID
                    );

                    let prodID = data.rows[0].product_id;
                    let insertRevQuery =
                      "INSERT INTO products_and_inventory.product_revisions(product_id, hardware_revision, software_revision) VALUES (" +
                      SqlString.escape(prodID) +
                      ", 'Unspecified', 'Unspecified') RETURNING revision_id;";
                    db.query(insertRevQuery, (err, data2) => {
                      if (err) {
                        res.json({
                          success: false,
                          msg:
                            "An error occurred while inserting product revision: " +
                            err,
                        });
                      } else if (data2) {
                        let revID = data2.rows[0].revision_id;

                        ActionTracker.trackAction(
                          "Inserted a revision",
                          insertRevQuery,
                          "products_and_inventory.product_revisions",
                          req.session.employeeID,
                          req.session.permissions
                        );
                        ActionTracker.insertProductRevisionHistoricalRecord({
                          id: revID,
                          product_id: prodID,
                          hardware_revision: "Unspecified",
                          software_revision: "Unspecified",
                        });

                        let insertStandard =
                          "INSERT INTO products_and_inventory.product_standards(average_cost, average_time_in_minutes, job_type_id, revision_id) VALUES (" +
                          SqlString.escape(
                            req.body.requiredFields.defaultCost
                          ) +
                          ", " +
                          SqlString.escape(
                            req.body.requiredFields.defaultTAT * 1440
                          ) +
                          ", 1, " +
                          SqlString.escape(revID) +
                          ");";
                        db.query(insertStandard, (err, data) => {
                          if (err) {
                            res.json({
                              success: false,
                              msg:
                                "An error occurred while inserting product standards: " +
                                err,
                            });
                          } else {
                            ActionTracker.trackAction(
                              "Inserted a standard",
                              insertStandard,
                              "products_and_inventory.product_standards",
                              req.session.employeeID,
                              req.session.permissions
                            );

                            let productVendorInsert =
                              "INSERT INTO purchasing.product_vendor_details (revision_id, vendor_id, is_primary_vendor) VALUES (" +
                              SqlString.escape(revID) +
                              ", " +
                              SqlString.escape(
                                req.body.requiredFields.primaryVendor.id
                              ) +
                              ", true ) ";
                            db.query(productVendorInsert, (err, data) => {
                              if (err) {
                                res.json({
                                  success: false,
                                  msg:
                                    "An error occurred while inserting product vendor details: " +
                                    err,
                                });
                              } else {
                                ActionTracker.trackAction(
                                  "Inserted a product vendor detail",
                                  productVendorInsert,
                                  "purchasing.product_vendor_details",
                                  req.session.employeeID,
                                  req.session.permissions
                                );

                                let enabledlocs =
                                  req.body.requiredFields.enabled;

                                let promises = [];

                                enabledlocs.forEach((loc) => {
                                  let enabledInsert =
                                    "INSERT INTO products_and_inventory.enabled_status_location (enablement_status_id, location_id, product_id) VALUES (" +
                                    SqlString.escape(loc.enabled_status.id) +
                                    "," +
                                    SqlString.escape(loc.location_id) +
                                    "," +
                                    SqlString.escape(prodID) +
                                    ");";
                                  promises.push(
                                    db
                                      .query(enabledInsert)
                                      .then((data) => {
                                        ActionTracker.trackAction(
                                          "Inserted a Enabled Status Location",
                                          enabledInsert,
                                          "products_and_inventory.enabled_status_location",
                                          req.session.employeeID,
                                          req.session.permissions
                                        );
                                        return true;
                                      })
                                      .catch((err) => {
                                        return false;
                                      })
                                  );
                                });
                                Promise.all(promises).then((values) => {
                                  if (!values.includes(false)) {
                                    res.json({ success: true });
                                  } else {
                                    res.json({
                                      success: false,
                                      msg:
                                        "An error occurred while inserting enabled status location ",
                                    });
                                  }
                                });
                              }
                            });
                          }
                        });
                      }
                    });
                  }
                })
              );
            } else if (req.body.requiredFields.originalSKU.id >= 0) {
              let updateQuery =
                "UPDATE products_and_inventory.products " +
                " SET description=" +
                SqlString.escape(req.body.requiredFields.description) +
                "," +
                " upc_code=" +
                SqlString.escape(req.body.requiredFields.upc) +
                ", stock_keeping_unit=" +
                SqlString.escape(req.body.requiredFields.sku) +
                ", line_of_business_id=" +
                SqlString.escape(req.body.requiredFields.LOB.id) +
                ", product_type_id=" +
                SqlString.escape(req.body.requiredFields.type.id) +
                ", platform_id=" +
                SqlString.escape(req.body.requiredFields.platform.id) +
                ", length=" +
                SqlString.escape(req.body.requiredFields.length) +
                ", width=" +
                SqlString.escape(req.body.requiredFields.width) +
                ", height=" +
                SqlString.escape(req.body.requiredFields.height) +
                ", weight=" +
                SqlString.escape(req.body.requiredFields.weight) +
                (req.body.requiredFields.specialInstructions!==""?(", special_instructions=" +
                SqlString.escape(req.body.requiredFields.specialInstructions)):", special_instructions = NULL") +
                (req.body.requiredFields.maxNoOfRepairs!==""?(", max_no_of_repairs=" +
                SqlString.escape(req.body.requiredFields.maxNoOfRepairs)):", max_no_of_repairs = NULL") +
                (req.body.requiredFields.nsn!==""?(", nsn=" +
                SqlString.escape(req.body.requiredFields.nsn)):", nsn = NULL") +
                "  WHERE product_id = " +
                SqlString.escape(req.body.requiredFields.originalSKU.id);
              db.query(updateQuery, (err, data) => {
                if (err) {
                  res.json({
                    success: false,
                    msg:
                      "An error occurred while updating the products: " + err,
                  });
                  return;
                }

                let actionID = ActionTracker.trackAction(
                  "Updated a product",
                  updateQuery,
                  "products_and_inventory.products",
                  req.session.employeeID,
                  req.session.permissions
                );
                ActionTracker.insertProductHistoricalRecord(
                  req.body.requiredFields,
                  actionID
                );
                let enabledlocs = req.body.requiredFields.enabled;

                let promises = [];

                enabledlocs.forEach((loc) => {
                  let enabledUpdate =
                    "UPDATE products_and_inventory.enabled_status_location set enablement_status_id = " +
                    SqlString.escape(loc.enabled_status.id) +
                    "WHERE location_id = " +
                    SqlString.escape(loc.location_id) +
                    " AND product_id = " +
                    SqlString.escape(loc.product_id) +
                    ";";
                  promises.push(
                    db
                      .query(enabledUpdate)
                      .then((data) => {
                        ActionTracker.trackAction(
                          "Updated a Enabled Status Location",
                          enabledUpdate,
                          "products_and_inventory.enabled_status_location",
                          req.session.employeeID,
                          req.session.permissions
                        );
                        return true;
                      })
                      .catch((err) => {
                        console.log(err);
                        return false;
                      })
                  );
                });
                Promise.all(promises).then((values) => {
                  if (!values.includes(false)) {
                    res.json({ success: true });
                  } else {
                    res.json({
                      success: false,
                      msg:
                        "An error occurred while updating enabled status location ",
                    });
                  }
                });
              });
            }
          }
        );
      }
    });
  }

  addPlatform(app, db) {
    app.post("/addPlatform", (req, res) => {
      if (
        req.session.permissions.some((p) => p.name === "Order-Entry") ||
        req.session.permissions.some((p) => p.name === "Senior-Manager") ||
        req.session.permissions.some((p) => p.name === "admin")
      ) {
        let insertQuery =
          "INSERT INTO products_and_inventory.platforms(platform_description) VALUES (" +
          SqlString.escape(req.body.name) +
          ") RETURNING platform_id;";
        db.query(insertQuery, (err, data) => {
          if (err) {
            console.log(err);
            res.json({
              success: false,
              msg: "An error occurred while inserting the platform: " + err,
            });
            return;
          }
          ActionTracker.trackAction(
            "Added a Platform",
            insertQuery,
            "products_and_inventory.platforms",
            req.session.employeeID,
            req.session.permissions
          );
          ActionTracker.insertPlatformHistoricalRecord({
            id: data.rows[0].platform_id,
            description: req.body.name,
          });
          res.json({ success: true, id: data.rows[0].platform_id });
        });
      }
    });
  }
  saveStandard(app, db) {
    app.post("/saveStandard", (req, res) => {
      if (
        req.session.permissions.some((p) => p.name === "admin") ||
        req.session.permissions.some((p) => p.name === "Order-Entry") ||
        req.session.permissions.some((p) => p.name === "Senior-Manager")
      ) {
        db.query(
          "SELECT * FROM products_and_inventory.product_standards WHERE revision_id = " +
            SqlString.escape(req.body.standard.revision.id) +
            " AND job_type_id=" +
            SqlString.escape(req.body.standard.jobtype.id),
          (err, data) => {
            if (err) {
              res.json({
                success: false,
                msg: "An error occurred while querying the standards: " + err,
              });
              return;
            } else if (data.rowCount > 0) {
              let updateQuery =
                "UPDATE products_and_inventory.product_standards set average_cost=" +
                SqlString.escape(req.body.standard.price) +
                ", average_time_in_minutes=" +
                SqlString.escape(req.body.standard.days * 24 * 60) +
                ", currency_type_id=" +
                SqlString.escape(req.body.standard.currency.id) +
                " WHERE product_standards_id=" +
                SqlString.escape(data.rows[0].product_standards_id);
              db.query(updateQuery, (err, data) => {
                if (err) {
                  res.json({
                    success: false,
                    msg:
                      "An error occurred while updating the standards: " + err,
                  });
                  return;
                } else {
                  ActionTracker.trackAction(
                    "Updated a Product Standard",
                    insertQuery,
                    "products_and_inventory.product_standards",
                    req.session.employeeID,
                    req.session.permissions
                  );
                  res.json({ success: true });
                }
              });
            } else if (data.rowCount === 0) {
              let insertQuery =
                "INSERT INTO products_and_inventory.product_standards(" +
                "average_cost, average_time_in_minutes, job_type_id, revision_id, currency_type_id)" +
                " VALUES ( " +
                SqlString.escape(req.body.standard.price) +
                ", " +
                SqlString.escape(req.body.standard.days * 24 * 60) +
                ", " +
                SqlString.escape(req.body.standard.jobtype.id) +
                ", " +
                SqlString.escape(req.body.standard.revision.id) +
                ", " +
                SqlString.escape(req.body.standard.currency.id) +
                ");";
              db.query(insertQuery, (err, data) => {
                if (err) {
                  res.json({
                    success: false,
                    msg:
                      "An error occurred while inserting the standards: " + err,
                  });
                  return;
                } else {
                  ActionTracker.trackAction(
                    "Added a product standard",
                    insertQuery,
                    "products_and_inventory.product_standards",
                    req.session.employeeID,
                    req.session.permissions
                  );
                  res.json({ success: true });
                }
              });
            }
          }
        );
      } else {
        res.json({
          success: false,
          msg: "You do not have the permissions to do this.",
        });
      }
    });
  }
  saveRevision(app, db) {
    app.post("/saveRevision", (req, res) => {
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
                let revID = req.body.newRevision.id;
                let skuID = req.body.newRevision.prodID;
                let hRev = req.body.newRevision.hardRev;
                hRev = SqlString.escape(hRev);
                let sRev = req.body.newRevision.softRev;
                sRev = SqlString.escape(sRev);

                if (hRev != "" && sRev != "" && revID === -1) {
                  let insertRevisionQuery =
                    "INSERT INTO products_and_inventory.product_revisions( " +
                    " product_id, hardware_revision, software_revision) " +
                    " VALUES ( " +
                    skuID +
                    ", " +
                    hRev +
                    ", " +
                    sRev +
                    ") RETURNING revision_id";
                  db.query(insertRevisionQuery, (err2, data2) => {
                    if (err2) {
                      res.json({
                        success: false,
                        msg: "An error occurred while inserting: " + err2,
                      });
                    } else if (data2 && data2.rowCount > 0) {
                      ActionTracker.trackAction(
                        "Added Revision",
                        insertRevisionQuery,
                        "products_and_inventory.product_revisions",
                        req.session.employeeID,
                        req.session.permissions
                      );

                      ActionTracker.trackAction(
                        "Inserted a Revisions",
                        insertQuery,
                        "products_and_inventory.product_revisions",
                        req.session.employeeID,
                        req.session.permissions
                      );
                      ActionTracker.insertProductRevisionHistoricalRecord({
                        id: data2.rows[0].revision_id,
                        product_id: skuID,
                        hardware_revision: hRev,
                        software_revision: sRev,
                      });

                      res.json({
                        success: true,
                        revID: data2.rows[0].revision_id,
                      });
                    }
                  });
                } else if (hRev != "" && sRev != "" && revID > -1) {
                  db.query(
                    "UPDATE products_and_inventory.product_revisions SET hardware_revision=" +
                      SqlString.escape(hRev) +
                      ", software_revision=" +
                      SqlString.escape(sRev) +
                      " WHERE revision_id = " +
                      SqlString.escape(revID) +
                      ";",
                    (err, data) => {
                      if (err) {
                        res.json({
                          success: false,
                          msg:
                            "An error occurred while updating the revision: " +
                            err,
                        });
                      } else {
                        ActionTracker.trackAction(
                          "Updated a Revisions",
                          updateQuery,
                          "products_and_inventory.product_revisions",
                          req.session.employeeID,
                          req.session.permissions
                        );
                        ActionTracker.insertProductRevisionHistoricalRecord({
                          id: revID,
                          product_id: skuID,
                          hardware_revision: hRev,
                          software_revision: sRev,
                        });
                        res.json({ success: true });
                      }
                    }
                  );
                }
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
  getPlatforms(app, db) {
    app.get("/getPlatforms", (req, res) => {
      db.query(
        "SELECT json_agg(p) as platforms FROM (SELECT platform_id as id, platform_description as name FROM products_and_inventory.platforms) p",
        (err, data) => {
          if (err) {
            res.json({
              success: false,
              msg: "An error occurred while querying platforms: " + err,
            });
            return;
          }
          res.json({ success: true, platforms: data.rows[0].platforms });
        }
      );
    });
  }
  getOEMs(app, db) {
    app.get("/getOEMs", (req, res) => {
      db.query(
        "SELECT json_agg(o) as oems FROM (SELECT oem_id as id, company_name as name FROM products_and_inventory.original_manufactures) o",
        (err, data) => {
          if (err) {
            res.json({
              success: false,
              msg: "An error occurred while querying OEMs: " + err,
            });
            return;
          }
          res.json({ success: true, oems: data.rows[0].oems });
        }
      );
    });
  }
  getRevisions(app, db) {
    app.get("/getRevisions", (req, res) => {
      db.query(
        "SELECT json_agg(rev) as revisions FROM (SELECT revision_id as id, CONCAT(hardware_revision, '/', software_revision) as name, hardware_revision, software_revision, product_id FROM products_and_inventory.product_revisions) rev",
        (err, data) => {
          if (err) {
            res.json({
              success: false,
              msg: "An error occurred while querying revisions: " + err,
            });
            return;
          }
          res.json({ success: true, revisions: data.rows[0].revisions });
        }
      );
    });
  }

  getVendorProduct(app, db) {
    app.post("/getVendorProduct", (req, res) => {
      db.query(
        "SELECT row_to_json(v) as vendorprod FROM (SELECT * FROM purchasing.product_vendor_details WHERE revision_id=" +
          SqlString.escape(req.body.revision.id) +
          " AND vendor_id=" +
          SqlString.escape(req.body.vendor.id) +
          ") v",
        (err, data) => {
          if (err) {
            res.json({
              success: false,
              msg: "An error occurred while querying vendor products",
            });
          } else if (data && data.rowCount > 0) {
            res.json({ success: true, vendorProduct: data.rows[0].vendorprod });
          } else {
            res.json({
              success: false,
              msg: "No details found for this revision and vendor.",
            });
          }
        }
      );
    });
  }

  getStandard(app, db) {
    app.post("/getStandard", (req, res) => {
      db.query(
        "SELECT row_to_json(ps) as standard FROM (SELECT *, (SELECT row_to_json(c) from (SELECT currency_type_id as id, currency_name as name FROM purchasing.currency_type WHERE currency_type.currency_type_id = product_standards.currency_type_id ) c )  as currency FROM products_and_inventory.product_standards WHERE revision_id=" +
          SqlString.escape(req.body.revision.id) +
          " AND job_type_id=" +
          SqlString.escape(req.body.jobtype.id) +
          ") ps",
        (err, data) => {
          if (err) {
            res.json({
              success: false,
              msg: "An error occurred while querying product standards: " + err,
            });
          } else if (data && data.rowCount > 0) {
            res.json({ success: true, standard: data.rows[0].standard });
          } else {
            res.json({
              success: false,
              msg: "No details found for this revision and job type.",
            });
          }
        }
      );
    });
  }

  getProducts(app, db) {
    app.post("/getProducts", (req, res) => {
      let pageIndex = 0;
      if (!isNaN(req.body.pageIndex)) {
        pageIndex = req.body.pageIndex;
      }
      let pageSize = 10;
      if (!isNaN(req.body.pageSize)) {
        pageSize = req.body.pageSize;
      }
      let SKUFilter = "'%%'";
      if (req.body.SKUFilter) {
        SKUFilter = SqlString.escape("%" + req.body.SKUFilter + "%");
      }

      let descriptionFilter = "'%%'";
      if (req.body.descriptionFilter) {
        descriptionFilter = SqlString.escape(
          "%" + req.body.descriptionFilter + "%"
        );
      }

      let slaCustomerFilter = "'%%'";
      if (req.body.slaCustomerFilter) {
        slaCustomerFilter = SqlString.escape(
          "'%" + req.body.slaCustomerFilter + "%'"
        );
      }

      let query = "(SELECT json_agg(prods) as productslist, (SELECT COUNT(*) FROM products_and_inventory.products WHERE stock_keeping_unit ilike " +
      SKUFilter +
      " AND description ilike " +
      descriptionFilter +
      ") as total FROM " +
      "(SELECT  " +
      " pr.product_id as id, " +
      " pr.stock_keeping_unit as sku, " +
      " pr.description as description,  " +
      " pr.upc_code as upc, " +
      ' pr.max_no_of_repairs as "maxNoOfRepairs", ' +
      ' pr.height as height, pr.length as length, pr.width as width, pr.weight as weight, pr.special_instructions as "specialInstructions", ' +
      "  (SELECT json_agg(rev) as revisions FROM (SELECT revision_id as id, CONCAT(hardware_revision, '/', software_revision) as name, hardware_revision, software_revision, product_id " +
      "   FROM products_and_inventory.product_revisions where product_revisions.product_id = pr.product_id) rev) as revisions, " +
      "  (SELECT json_agg(enabledLocs) as enabled FROM (SELECT location_id, product_id,  " +
      "      (select row_to_json(en) from (SELECT enablement_status_id as id, status_description as status FROM products_and_inventory.enablement_statuses where enablement_statuses.enablement_status_id = enabled_status_location.enablement_status_id) en) as enabled_status  " +
      "        FROM products_and_inventory.enabled_status_location where enabled_status_location.product_id = pr.product_id order by location_id ) enabledLocs) as enabled, " +
      " (SELECT row_to_json(platform) FROM (SELECT platform_id as id, platform_description as name FROM products_and_inventory.platforms WHERE platform_id = pr.platform_id) platform) as platform, " +
      " (SELECT row_to_json(ptypes) FROM (SELECT product_type_id as id, product_type as type FROM products_and_inventory.product_types WHERE product_types.product_type_id = pr.product_type_id ) ptypes) as ptype, " +

      " (SELECT json_agg(slas) FROM (SELECT contract_id as id, contract_name AS name, pr.stock_keeping_unit AS sku FROM customers.bids_and_contracts "+
      " WHERE status_id = 9 AND customer_id IN (SELECT customer_id FROM customers.customers WHERE customer_name ILIKE "+slaCustomerFilter+") "+
      " AND contract_id IN (SELECT contract_id FROM customers.prices WHERE product_revision_id IN "+
      " (SELECT revision_id FROM products_and_inventory.product_revisions WHERE product_id = pr.product_id ) ) ) slas) as slas, " +

      " (SELECT row_to_json(line) FROM (SELECT line_of_business_id as id, description FROM products_and_inventory.lines_of_business lobs WHERE pr.line_of_business_id = lobs.line_of_business_id) line) as lob " +
      " FROM products_and_inventory.products pr WHERE product_id in (SELECT product_id FROM products_and_inventory.products WHERE stock_keeping_unit ilike " +
      SKUFilter +
      " AND description ilike " +
      descriptionFilter +
      " ORDER BY product_id limit " +
      pageSize +
      " offset " +
      pageSize * pageIndex +
      ")  ORDER BY pr.product_id) prods)"

      db.query(query)
        .then((data) => {
          res.json({
            success: true,
            products: data.rows[0].productslist,
            total: parseInt(data.rows[0].total),
          });
        })
        .catch((err) => {
          console.log(err);
          res.json({
            success: false,
            msg: "An error occurred while querying products: " + err,
          });
        });
    });
  }

  getEnabledLocations(app, db) {
    app.get("/getEnabledLocations", (req, res) => {
      db.query(
        "SELECT json_agg(enabledLocs) as enabled FROM (SELECT location_id, product_id, " +
          " (select row_to_json(en) from (SELECT enablement_status_id as id, status_description as status FROM products_and_inventory.enablement_statuses where enablement_statuses.enablement_status_id = enabled_status_location.enablement_status_id) en) as enabled_status " +
          "  FROM products_and_inventory.enabled_status_location) enabledLocs"
      )
        .then((data) => {
          res.json({ success: true, enabledLocation: data.rows[0].enabled });
        })
        .catch((err) => {
          res.json({
            success: false,
            msg:
              "An error occurred while querying the enabled locations: " + err,
          });
        });
    });
  }

  getProductTypes(app, db) {
    app.get("/getProductTypes", (req, res) => {
      db.query(
        "SELECT * FROM products_and_inventory.product_types",
        (err, data) => {
          if (err) {
            console.log(err);
            res.json({
              success: false,
              msg: "An error occurred while querying product types.",
            });
          } else if (data.rowCount > 0) {
            let productTypes = [];
            data.rows.forEach((row) => {
              productTypes.push({
                id: row.product_type_id,
                type: row.product_type,
              });
            });

            res.json({ success: true, productTypes: productTypes });
          } else {
            res.json({
              success: false,
              msg: "No product types found.",
            });
          }
        }
      );
    });
  }
  getManufacturers(app, db) {
    app.get("/getManufacturers", (req, res) => {
      db.query(
        "SELECT * FROM products_and_inventory.manufacturers",
        (err, data) => {
          if (err) {
            console.log(err);
            res.json({
              success: false,
              msg: "An error occurred while querying manufacturers.",
            });
          } else if (data.rowCount > 0) {
            let manufacturers = [];
            data.rows.forEach((row) => {
              manufacturers.push({
                id: row.manufacturer_id,
                name: row.manufacturer,
              });
            });

            res.json({ success: true, manufacturers: manufacturers });
          } else {
            res.json({
              success: false,
              msg: "No manufacturers found.",
            });
          }
        }
      );
    });
  }
  getLocations(app, db) {
    app.get("/getLocations", (req, res) => {
      db.query("SELECT * FROM organization.locations", (err, data) => {
        if (err) {
          console.log(err);
          res.json({
            success: false,
            msg: "An error occurred while querying locations.",
          });
        } else if (data.rowCount > 0) {
          let Locations = [];
          data.rows.forEach((row) => {
            Locations.push(row.location_name);
          });

          res.json({ success: true, locations: Locations });
        } else {
          res.json({
            success: false,
            msg: "No locations found.",
          });
        }
      });
    });
  }

  getLobs(app, db) {
    app.get("/getLobs", (req, res) => {
      db.query(
        "SELECT * FROM products_and_inventory.lines_of_business",
        (err, data) => {
          if (err) {
            console.log(err);
            res.json({
              success: false,
              msg: "An error occurred while querying Lobs.",
            });
          } else if (data.rowCount > 0) {
            let Lobs = [];
            data.rows.forEach((row) => {
              Lobs.push({
                id: row.line_of_business_id,
                description: row.description,
                lob: row.platform_id,
              });
            });

            res.json({ success: true, lobs: Lobs });
          } else {
            res.json({
              success: false,
              msg: "No Lobs found.",
            });
          }
        }
      );
    });
  }
  getEnabledStatuses(app, db) {
    app.get("/getEnabledStatuses", (req, res) => {
      db.query(
        "SELECT * FROM products_and_inventory.enablement_statuses",
        (err, data) => {
          if (err) {
            console.log(err);
            res.json({
              success: false,
              msg: "An error occurred while querying Lobs.",
            });
          } else if (data.rowCount > 0) {
            let EnabledStatuses = [];
            data.rows.forEach((row) => {
              EnabledStatuses.push({
                id: row.enablement_status_id,
                status: row.status_description,
              });
            });

            res.json({ success: true, enabledStatuses: EnabledStatuses });
          } else {
            res.json({
              success: false,
              msg: "No Enabled Statuses found.",
            });
          }
        }
      );
    });
  }
}

module.exports = ProductRouter;
