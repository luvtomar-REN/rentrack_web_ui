const bcrypt = require("bcrypt");
const nodemailer = require("nodemailer");
const crypto = require("crypto");
const e = require("express");
const SqlString = require("sqlstring");
const Atrack = require("../common/ActionTracker");
const ActionTracker = new Atrack();

class AccountRouter {
  constructor(app, db) {
    this.login(app, db);
    this.logout(app, db);
    this.isLoggedIn(app, db);
    this.reset(app, db);
    this.validatetoken(app, db);
    this.updatePassWithToken(app, db);
    this.getUsers(app, db);
    this.addUser(app, db);
    this.getEmployees(app, db);
    this.getUser(app, db);
    this.getPositions(app, db);
    this.getDepartments(app, db);
    this.getAddresses(app, db);
    this.saveUser(app, db);
    this.getPermissions(app, db);
  }

  getPermissions(app, db) {
    app.get("/getPermissions", (req, res) => {
      if (req.session.userID) {
        db.query(
          "SELECT *, (SELECT json_agg(p) FROM (SELECT web_permission_id as id, permission_name as name FROM web_backend.user_permissions JOIN web_backend.web_permissions ON web_permission_id = permission_id WHERE web_user_id = id) p) as permissions FROM web_backend.web_users WHERE id = '" +
            req.session.userID +
            "' LIMIT 1",
          (err, data) => {
            if (data && data.rowCount === 1) {
              if (
                data.rows[0].permissions.some((p) => p.name === "admin") ||
                data.rows[0].permissions.some((p) => p.name === "HR") ||
                req.body.user.id === req.session.userID
              ) {
                db.query(
                  "SELECT json_agg(p) as permissions FROM (SELECT permission_id as id, permission_name as name FROM web_backend.web_permissions) p",
                  (err, data) => {
                    if (err) {
                      console.log(err);
                      res.json({
                        success: false,
                        msg: "An error occured while querying permissions.",
                      });
                    } else if (data.rowCount > 0) {
                      res.json({
                        success: true,
                        permissions: data.rows[0].permissions,
                      });
                    } else {
                      res.json({
                        success: false,
                        msg: "No permissions found.",
                      });
                    }
                  }
                );
              } else {
                res.json({ success: false, msg: "Unauthorized action" });
              }
            } else {
              res.json({
                success: false,
                msg: "something went wrong while querying users.",
              });
            }
          }
        );
      }
    });
  }
  saveUser(app, db) {
    app.post("/saveUser", (req, res) => {
      if (req.session.userID) {
        db.query(
          "SELECT *, (SELECT json_agg(p) FROM (SELECT web_permission_id as id, permission_name as name FROM web_backend.user_permissions JOIN web_backend.web_permissions ON web_permission_id = permission_id WHERE web_user_id = id) p) as permissions FROM web_backend.web_users WHERE id = '" +
            req.session.userID +
            "' LIMIT 1",
          (err, data) => {
            if (data && data.rowCount === 1) {
              if (
                data.rows[0].permissions.some((p) => p.name === "admin") ||
                data.rows[0].permissions.some((p) => p.name === "HR") ||
                req.body.user.id === req.session.userID
              ) {
                let user = req.body.user;

                let updateQuery =
                  "UPDATE organization.employees SET position_id = " +
                  SqlString.escape(user.position.id) +
                  ", first_name = " +
                  SqlString.escape(user.first_name) +
                  ", last_name = " +
                  SqlString.escape(user.last_name) +
                  ", department_id = " +
                  SqlString.escape(user.department.id) +
                  ", supervisor_id = " +
                  SqlString.escape(user.supervisor.id) +
                  ", home_address_id = " +
                  SqlString.escape(user.address.id) +
                  ", work_email = " +
                  SqlString.escape(user.email) +
                  ", phone = " +
                  SqlString.escape(user.phone) +
                  ", location_id = " +
                  SqlString.escape(user.location.id) +
                  "WHERE employee_id =  (SELECT employee_id from web_backend.web_users WHERE web_users.id = " +
                  SqlString.escape(user.id) +
                  ")";

                db.query(updateQuery, (err) => {
                  if (err) {
                    res.json({
                      success: false,
                      msg: "Error updating the user: " + err,
                    });
                  } else {
                    let actionID = ActionTracker.trackAction(
                      "Updating user info",
                      updateQuery,
                      "organization.employees",
                      req.session.employeeID,
                      req.session.permissions
                    );
                    ActionTracker.insertEmployeesHistoricalRecord(
                      user,
                      actionID
                    );
                    res.json({ success: true });
                  }
                });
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

  login(app, db) {
    app.post("/login", (req, res) => {
      let username = req.body.username;
      let password = req.body.password;

      username = username.toLowerCase();
      username = username.replace(/[^a-zA-Z0-9 ]/g, "");

      db.query(
        "SELECT *, " +
          " (SELECT json_agg(p) FROM (SELECT web_permission_id as id, permission_name as name FROM web_backend.user_permissions JOIN web_backend.web_permissions ON web_permission_id = permission_id WHERE web_user_id = id) p) as permissions " +
          " FROM web_backend.web_users where username = '" +
          username +
          "' limit 1 ",
        (err, data, fields) => {
          if (err) {
            res.json({
              success: false,
              msg: "An Error occured, please try again",
            });
            console.log(err);
            return;
          }
          if (data && data.rowCount === 1) {
            bcrypt.compare(
              password,
              data.rows[0].password,
              (bcryptErr, verified) => {
                if (verified) {
                  req.session.userID = data.rows[0].id;
                  req.session.employeeID = data.rows[0].employee_id;
                  req.session.permissions = data.rows[0].permissions;
                  console.log(data.rows[0].permissions);
                  res.json({
                    success: true,
                    username: data.rows[0].username,
                    permissions: data.rows[0].permissions,
                  });
                } else {
                  res.json({
                    success: false,
                    msg: "Incorrect Password",
                  });
                }
              }
            );
          } else {
            res.json({
              success: false,
              msg: "User not found, please try again",
            });
          }
        }
      );
    });
  }
  logout(app, db) {
    app.post("/logout", (req, res) => {
      if (req.session.userID) {
        console.log("SESSION DESTROYED!!!!!!!!!!!");
        console.log(req.session);
        req.session.destroy();
        res.json({
          success: true,
        });
        return true;
      } else {
        res.json({
          success: false,
        });
        return false;
      }
    });
  }
  isLoggedIn(app, db) {
    app.post("/isLoggedIn", (req, res) => {
      if (req.session.userID) {
        db.query(
          "SELECT *, " +
            "(SELECT json_agg(p) FROM (SELECT web_permission_id as id, permission_name as name FROM web_backend.user_permissions JOIN web_backend.web_permissions ON web_permission_id = permission_id WHERE web_user_id = id) p) as permissions" +
            " FROM web_backend.web_users WHERE id = '" +
            req.session.userID +
            "' LIMIT 1",
          (err, data, fields) => {
            if (data && data.rowCount === 1) {
              res.json({
                success: true,
                username: data.rows[0].username,
                permissions: data.rows[0].permissions,
              });
              return true;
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
  reset(app, db) {
    app.post("/reset", (req, res) => {
      let email = req.body.email;
      email = email.toLowerCase();
      email = email.replace(/[^a-zA-Z0-9@.]/g, "");
      db.query(
        "select web_users.id as id, work_email from web_backend.web_users join organization.employees on employees.employee_id = web_users.employee_id where work_email = '" +
          email +
          "' LIMIT 1",
        (err, data, fields) => {
          if (err) {
            console.log(err);
          }
          const token = crypto.randomBytes(20).toString("hex");
          if (data && data.rowCount === 1) {
            let resetQuery =
              "UPDATE web_backend.web_users set reset_token = '" +
              token +
              "', token_expiry = to_timestamp(" +
              (Date.now() + 3600000) +
              " / 1000 ) WHERE id = '" +
              data.rows[0].id +
              "';";
            db.query(resetQuery, (err2, data2, fields2) => {
              if (err2) {
                console.log(err2);
                return false;
              }
            });

            this.sendEmail(
              data.rows[0].work_email,
              "Rentrack Passwrod Reset",
              "You are receiving this email because you (or someone else) recently made a request to reset the password of your Rentrack account. \n\n" +
                "Please click on the following link, or paste the token into your browser to complete the process within one hour:\n\n" +
                `Token: ${token} \n\n Link: http://localhost:3000/reset/${token}` +
                " \n\nIf you did not request this, please ignore this email and your password will remain the same.\n\nUltra Magnus"
            );

            res.json({
              success: true,
            });
          } else {
            res.json({
              success: false,
              msg: "Could not find the email",
            });
          }
          return true;
        }
      );
    });
  }
  validatetoken(app, db) {
    app.post("/validatetoken", (req, res) => {
      let token = req.body.token;
      token = token.toLowerCase();
      token = token.replace(/[^a-zA-Z0-9]/g, "");

      db.query(
        "SELECT * FROM web_backend.web_users where reset_token = '" +
          token +
          "' and token_expiry > to_timestamp(" +
          Date.now() +
          " / 1000 ) LIMIT 1",
        (err, data, fields) => {
          if (err) {
            console.log(err);
            res.json({
              success: false,
              msg: "An error occured. Please try again.",
            });
          } else if (data && data.rowCount === 1) {
            res.json({
              success: true,
              username: data.rows[0].username,
              token: data.rows[0].reset_token,
            });
          } else {
            res.json({
              success: false,
              msg: "This token does not exist or is no longer valid.",
            });
          }
        }
      );

      return;
    });
  }
  updatePassWithToken(app, db) {
    app.post("/updatePassWithToken", (req, res) => {
      let token = req.body.token;
      token = token.toLowerCase();
      token = token.replace(/[^a-zA-Z0-9]/g, "");

      let newPassword = req.body.newPassword;
      let confirmPassword = req.body.confirmPassword;

      if (
        newPassword !== confirmPassword ||
        newPassword.length < 8 ||
        !new RegExp("^(?=.*[a-z])(?=.*[A-Z])(?=.*[0-9])(?=.{8,})").test(
          newPassword
        )
      ) {
        res.json({
          success: false,
        });
      } else {
        db.query(
          "SELECT * FROM web_backend.web_users where reset_token = '" +
            token +
            "' and token_expiry > to_timestamp(" +
            Date.now() +
            " / 1000 ) LIMIT 1",
          (err, data, fields) => {
            if (err) {
              console.log(err);
              res.json({
                success: false,
                msg: "An error occured. Please try again.",
              });
            } else if (data && data.rowCount === 1) {
              let pswrd = bcrypt.hashSync(newPassword, 12);
              db.query(
                "UPDATE web_backend.web_users set password='" +
                  pswrd +
                  "', reset_token='' WHERE id='" +
                  data.rows[0].id +
                  "'",
                (err2, data2, fields2) => {
                  if (err2) {
                    console.log(err2);
                    res.json({
                      success: false,
                      msg: "An error occured while updating please try again.",
                    });
                  } else {
                    res.json({
                      success: true,
                    });
                  }
                }
              );
            } else {
              res.json({
                success: false,
                msg: "This token does not exist or is no longer valid.",
              });
            }
          }
        );
      }

      return;
    });
  }

  getUser(app, db) {
    //Gets the user details of requesting user
    app.get("/getUser", (req, res) => {
      if (req.session.userID) {
        db.query(
          "SELECT *, (SELECT json_agg(p) FROM (SELECT web_permission_id as id, permission_name as name FROM web_backend.user_permissions JOIN web_backend.web_permissions ON web_permission_id = permission_id WHERE web_user_id = id) p) as permissions FROM web_backend.web_users WHERE id = '" +
            req.session.userID +
            "' LIMIT 1",
          (err, data, fields) => {
            if (data && data.rowCount === 1) {
              db.query(
                "SELECT row_to_json(u) as user FROM " +
                  " (SELECT id,  " +
                  "  e.employee_id,   " +
                  "  username, " +
                  "  (SELECT json_agg(p) FROM (SELECT web_permission_id as id, permission_name as name FROM web_backend.user_permissions JOIN web_backend.web_permissions ON web_permission_id = permission_id WHERE web_user_id = id) p) as permissions, " +
                  "  first_name, last_name, " +
                  "  work_email as email, " +
                  "  phone, " +
                  `  sick_days_remaining AS "sickDaysRemaining", ` +
                  " (SELECT row_to_json(p) FROM (SELECT position_id as id, position_name as name FROM organization.position_name WHERE position_name.position_id = e.position_id) p ) AS position, " +
                  " (SELECT row_to_json(d) FROM (SELECT department_id as id, department_name as name FROM organization.departments WHERE departments.department_id = e.department_id) d) as department, " +
                  " (SELECT row_to_json(s) FROM (SELECT employee_id as id, CONCAT(first_name, ' ' ,last_name) as name, work_email as email, phone FROM organization.employees e2 WHERE e.supervisor_id = e2.employee_id) s) as supervisor, " +
                  " (SELECT row_to_json(h) FROM (SELECT address_id as id,  CONCAT(suite, ' ', street_1, ' ', street_2, ' ', city, ' ', state_province, ' ', country, ' ', postal_code) as name, * FROM organization.addresses WHERE addresses.address_id = home_address_id ) h) as address, " +
                  " (SELECT row_to_json(l) FROM (SELECT location_id as id, location_name as name, shipping_address_id FROM organization.locations WHERE locations.location_id = e.location_id) l) as location " +
                  " FROM web_backend.web_users JOIN organization.employees e ON web_users.employee_id = e.employee_id WHERE web_users.id = '" +
                  req.session.userID +
                  "' ) u ",
                (err2, data2, fields2) => {
                  if (data2 && data2.rowCount > 0) {
                    res.json({
                      success: true,
                      user: data2.rows[0].user,
                    });
                    return true;
                  } else if (err2) {
                    console.log(
                      "An error occured while querying the users:\n\n" + err2
                    );

                    res.json({
                      success: false,
                      msg: "An error occured while querying the users: " + err2,
                    });
                  }
                }
              );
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
  getUsers(app, db) {
    app.post("/getUsers", (req, res) => {
      if (req.session.userID) {
        db.query(
          "SELECT *, (SELECT json_agg(p) FROM (SELECT web_permission_id as id, permission_name as name FROM web_backend.user_permissions JOIN web_backend.web_permissions ON web_permission_id = permission_id WHERE web_user_id = id) p) as permissions FROM web_backend.web_users WHERE id = '" +
            req.session.userID +
            "' LIMIT 1",
          (err, data, fields) => {
            if (data && data.rowCount === 1) {
              if (
                data.rows[0].permissions.some((p) => p.name === "admin") ||
                data.rows[0].permissions.some((p) => p.name === "HR") ||
                data.rows[0].permissions.some((p) => p.name === "Manager")
              ) {
                db.query(
                  "SELECT json_agg(u) as users FROM " +
                    " (SELECT id,  " +
                    "  username, " +
                    "  (SELECT json_agg(p) FROM (SELECT web_permission_id as id, permission_name as name FROM web_backend.user_permissions JOIN web_backend.web_permissions ON web_permission_id = permission_id WHERE web_user_id = id) p) as permissions, " +
                    "  first_name, last_name, " +
                    "  work_email as email, " +
                    "  phone, " +
                    " (SELECT row_to_json(p) FROM (SELECT position_id as id, position_name as name FROM organization.position_name WHERE position_name.position_id = e.position_id) p ) AS position, " +
                    " (SELECT row_to_json(d) FROM (SELECT department_id as id, department_name as name FROM organization.departments WHERE departments.department_id = e.department_id) d) as department, " +
                    " (SELECT row_to_json(s) FROM (SELECT employee_id as id, CONCAT(first_name, ' ' ,last_name) as name, work_email as email, phone FROM organization.employees e2 WHERE e.supervisor_id = e2.employee_id) s) as supervisor, " +
                    " (SELECT row_to_json(h) FROM (SELECT address_id as id, CONCAT(suite, ' ', street_1, ' ', street_2, ' ', city, ' ', state_province, ' ', country, ' ', postal_code) as name, * FROM organization.addresses WHERE addresses.address_id = home_address_id ) h) as address, " +
                    " (SELECT row_to_json(l) FROM (SELECT location_id as id, location_name as name, shipping_address_id FROM organization.locations WHERE locations.location_id = e.location_id) l) as location " +
                    " FROM web_backend.web_users JOIN organization.employees e ON web_users.employee_id = e.employee_id ) u ",
                  (err2, data2, fields2) => {
                    if (data2 && data2.rowCount > 0) {
                      res.json({
                        success: true,
                        users: data2.rows[0].users,
                      });
                      return true;
                    } else if (err2) {
                      console.log(
                        "An error occured while querying the users:\n\n" + err2
                      );

                      res.json({
                        success: false,
                        msg:
                          "An error occured while querying the users: " + err2,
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
  addUser(app, db) {
    app.post("/addUser", (req, res) => {
      if (req.session.userID) {
        db.query(
          "SELECT *, (SELECT json_agg(p) FROM (SELECT web_permission_id as id, permission_name as name FROM web_backend.user_permissions JOIN web_backend.web_permissions ON web_permission_id = permission_id WHERE web_user_id = id) p) as permissions FROM web_backend.web_users WHERE id = '" +
            req.session.userID +
            "' LIMIT 1",
          (err, data, fields) => {
            if (data && data.rowCount === 1) {
              if (
                data.rows[0].permissions.some((p) => p.name === "admin") ||
                data.rows[0].permissions.some((p) => p.name === "HR") //Permitted roles to add users
              ) {
                let username = req.body.username;
                username = username.toLowerCase();
                username = username.replace(/[^a-zA-Z0-9 ]/g, "");

                let employee = req.body.employee;

                const token = crypto.randomBytes(20).toString("hex");
                let permissions = req.body.permissions;
                permissions.forEach((permission) => {
                  permission.name = permission.name.replace(/[^a-zA-Z]/g, "");
                });
                let adduserQuery =
                  "INSERT INTO web_backend.web_users ( " +
                  " username, password, employee_id, reset_token, token_expiry) " +
                  " VALUES ('" +
                  username +
                  "', 'Needs Reset', '" + //password, unencrypted so this will never work
                  SqlString.escape(employee.id) +
                  "', '" +
                  token +
                  "', to_timestamp(" +
                  (Date.now() + 31540000000) + //One calender year
                  " / 1000 )) returning id ";
                db.query(adduserQuery, (err2, data2, fields2) => {
                  if (err2) {
                    console.log(err);
                    res.json({
                      success: false,
                      msg: "An error occured while creating the user.",
                    });
                  } else if (data2.rowCount > 0) {
                    let id = data2.rows[0].id;

                    let promises = [];
                    permissions.forEach((permission) => {
                      promises.push(
                        db.query(
                          "INSERT INTO web_backend.user_permissions (web_user_id, web_permission_id) VALUES ( " +
                            id +
                            " , " +
                            SqlString.escape(permission.id) +
                            " )"
                        )
                      );
                    });

                    this.sendEmail(
                      employee.email,
                      "Rentrack New User",
                      "You are receiving this email because a Rentrack account has just been made with your email.  \n\n" +
                        "To activate your account please click on the following link and enter in your token:\n\n" +
                        `Token: ${token} \n\n Link: http://`+process.env.DBIP+`:3000/reset` +
                        " \n\nIf you are having troubles please email it@renrns.com .\n\nUltra Magnus"
                    );

                    Promise.all(promises).then((values) => {
                      ActionTracker.trackAction(
                        "Added User",
                        adduserQuery,
                        "web_backend.web_users",
                        req.session.employeeID,
                        req.session.permissions
                      );
                    });
                    res.json({ success: true });
                  }
                });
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
          msg: "Please Log In",
        });
        return false;
      }
    });
  }

  getEmployees(app, db) {
    app.get("/getEmployees", (req, res) => {
      db.query("SELECT * FROM organization.employees", (err, data) => {
        if (err) {
          console.log(err);
          res.json({
            success: false,
            msg: "An error occured while querying Employees.",
          });
        } else if (data.rowCount > 0) {
          let Employees = [];
          data.rows.forEach((row) => {
            Employees.push({
              name: row.first_name + " " + row.last_name,
              id: row.employee_id,
              email: row.work_email,
            });
          });

          res.json({ success: true, employees: Employees });
        } else {
          res.json({
            success: false,
            msg: "No Employees found.",
          });
        }
      });
    });
  }
  getPositions(app, db) {
    app.get("/getPositions", (req, res) => {
      db.query(
        "SELECT json_agg(p) as positions FROM (SELECT position_id as id, position_name as name FROM organization.position_name) p",
        (err, data) => {
          if (err) {
            console.log(err);
            res.json({
              success: false,
              msg: "An error occured while querying Positions.",
            });
          } else if (data.rowCount > 0) {
            res.json({ success: true, positions: data.rows[0].positions });
          } else {
            res.json({
              success: false,
              msg: "No Positions found.",
            });
          }
        }
      );
    });
  }
  getAddresses(app, db) {
    app.get("/getAddresses", (req, res) => {
      db.query(
        "SELECT json_agg(d) as addresses FROM (SELECT address_id as id, CONCAT(suite, ' ', street_1, ' ', street_2, ' ', city, ' ', state_province, ' ', country, ' ', postal_code) as name, * FROM organization.addresses WHERE address_status_id = 1 ORDER BY suite, city) d",
        (err, data) => {
          if (err) {
            console.log(err);
            res.json({
              success: false,
              msg: "An error occured while querying Addresses.",
            });
          } else if (data.rowCount > 0) {
            res.json({ success: true, addresses: data.rows[0].addresses });
          } else {
            res.json({
              success: false,
              msg: "No Addresses found.",
            });
          }
        }
      );
    });
  }
  getDepartments(app, db) {
    app.get("/getDepartments", (req, res) => {
      db.query(
        "SELECT json_agg(d) as departments FROM (SELECT department_id as id, department_name as name, department_head as head_id FROM organization.departments) d",
        (err, data) => {
          if (err) {
            console.log(err);
            res.json({
              success: false,
              msg: "An error occured while querying Departments.",
            });
          } else if (data.rowCount > 0) {
            res.json({ success: true, departments: data.rows[0].departments });
          } else {
            res.json({
              success: false,
              msg: "No Departments found.",
            });
          }
        }
      );
    });
  }
  sendEmail(to, subject, message) {
    const transporter = nodemailer.createTransport({
      host: "smtp.office365.com",
      port: 587,
      secure: false,
      auth: {
        user: process.env.email,
        pass: process.env.emailPass,
      },
    });
    let msg = transporter.sendMail(
      {
        from: process.env.email,
        to: to,
        subject: subject,
        text: message,
      },
      (err, msg) => {
        if (err) {
          console.log(err);
        } else {
          console.log("Email sent: " + msg.response);
        }
      }
    );
  }
}
module.exports = AccountRouter;
