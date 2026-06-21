const e = require("express");
const de = require("deasync");
const Atrack = require("../common/ActionTracker");
const dotenv = require("dotenv").config({ path: __dirname + "/.env" });
const fs = require("fs");
const SqlString = require("sqlstring");
const pgsql = require("pg").Pool;
const nodemailer = require("nodemailer");
const url = require("url");
const formidable = require("formidable");
const postgres = require("postgres");
const { LargeObjectManager } = require("postgres-large-object");
const { createWriteStream, createReadStream } = require("fs");

class HRRouter {
    constructor(app,db){
        this.getEmployees(app,db);
        this.updateEmployeeDetails(app,db);
        this.updateEmployeeAssignedResources(app,db);
        this.updateEmployeeResourcesAssigned(app,db);
        this.removeThisEmployee(app,db);
        this.addNewEmployee(app,db);
        this.getSupervisors(app,db);
        this.getCellPhoneModels(app,db);
        this.getVoipPhoneModels(app,db);
        this.getCompModels(app,db);
        this.getEmployeeSecurityLevels(app,db);
        this.saveEmployeeSecurityRecord(app,db);
        this.getBackupTypes(app,db);
        this.saveEmployeeTrainingRecord(app,db);
        this.getPositionsWithDetails(app,db);
        this.getAllTraining(app,db);
        this.getAllTrainingRecords(app,db);
        this.getAllEmployeeStatuses(app,db);
        this.getUserEmployeeBasicDetails(app,db);
        this.addNewEmergencyContact(app,db);
        this.saveEmergencyContactUpdates(app,db);
        this.deleteEmergencyContact(app,db);
        this.uploadTrainingPDF(app,db);
        this.uploadSecurityPDF(app,db);
        this.savePositionResourcesRequired(app,db);
        this.addNewTrainingToPosition(app,db);
        this.removeTrainingForPosition(app,db);
        this.savePositionBasicDetails(app,db);
        this.getTrainingPDF(app,db);
        this.getSecurityPDF(app,db);
        this.removeTrainingPDF(app,db);
        this.removeSecurityPDF(app,db);
        this.removeTrainingSecurityLocalFiles(app,db);
        this.getAutoBotReports(app,db);
        this.assignAutoBotReportsToEmployee(app,db);
        this.deleteAutoBotReportAssignments(app,db);
    }

    removeTrainingSecurityLocalFiles(app,db){
        app.post("/removeTrainingSecurityLocalFiles", (req,res) => {

            try {
                fs.readdir("../renweb/src/components/", (err,files) => {
                    files.forEach(file => {
                        console.log(file)
                        if (file.includes('securityPDF') || file.includes('trainingPDF')){
                            fs.unlinkSync("../renweb/src/components/"+file)
                        }
                    })
                })
                res.json({
                    success: true,
                })
            }
            catch(e){
                res.json({
                    success: false,
                    msg: "An error occurred while removing the local and temporary training and security pdf files - " + e,
                })
            }

        })
    }

    removeTrainingPDF(app,db){
        app.post("/removeTrainingPDF", (req,res) => {
            let oid = req.body.oid

            fs.readdir("../renweb/src/components/", (err,files) => {
                files.forEach(file => {
                    if (file.includes(oid.toString()) && file.includes('trainingPDF')){
                        fs.unlinkSync("../renweb/src/components/trainingPDF_"+oid.toString()+".PDF")
                    }
                })
            })

            let removeTrainingOIDQuery = `UPDATE organization.employee_training_records SET certificate_oid = NULL WHERE certificate_oid = ` + SqlString.escape(oid) +
            `; SELECT lo_unlink(`+SqlString.escape(oid)+`)`

            db.query(removeTrainingOIDQuery, (err,data) => {
                if (err){
                    res.json({
                        success: false,
                        msg: "An error occurred while removing the existing training pdf certificate - " + err,
                    })
                } else {
                    let ActionTracker = new Atrack()
                    ActionTracker.trackAction(
                      "Removed training PDF certificate for the selected employee training record from HR inteface.",
                      removeTrainingOIDQuery,
                      "organization.employee_training_records",
                      req.session.employeeID,
                      req.session.permissions
                    );
                    res.json({
                        success: true,
                    })
                }
            })
        })
    }

    removeSecurityPDF(app,db){
        app.post("/removeSecurityPDF", (req,res) => {
            let oid = req.body.oid

            fs.readdir("../renweb/src/components/", (err,files) => {
                files.forEach(file => {
                    if (file.includes(oid.toString()) && file.includes('securityPDF')){
                        fs.unlinkSync("../renweb/src/components/securityPDF_"+oid.toString()+".PDF")
                    }
                })
            })

            let removeSecurityOIDQuery = `UPDATE organization.employee_security_records SET certificate_oid = NULL WHERE certificate_oid = ` + SqlString.escape(oid) +
            `; SELECT lo_unlink(`+SqlString.escape(oid)+`)`

            db.query(removeSecurityOIDQuery, (err,data) => {
                if (err){
                    res.json({
                        success: false,
                        msg: "An error occurred while removing the existing security pdf certificate - " + err,
                    })
                } else {
                    let ActionTracker = new Atrack()
                    ActionTracker.trackAction(
                      "Removed security PDF certificate for the selected employee security record from HR inteface.",
                      removeSecurityOIDQuery,
                      "organization.employee_security_records",
                      req.session.employeeID,
                      req.session.permissions
                    );
                    res.json({
                        success: true,
                    })
                }
            })
        })
    }

    getTrainingPDF(app, db) {
      app.post("/getTrainingPDF", (req, res) => {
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
                  "../renweb/src/components/trainingPDF_" + oid.toString() + ".PDF"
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

    getSecurityPDF(app, db) {
      app.post("/getSecurityPDF", (req, res) => {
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
                  "../renweb/src/components/securityPDF_" + oid.toString() + ".PDF"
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

    savePositionBasicDetails(app,db){
        app.post("/savePositionBasicDetails", (req,res) => {
            db.query(
                "SELECT *, (SELECT json_agg(p) FROM (SELECT web_permission_id as id, permission_name as name FROM web_backend.user_permissions JOIN web_backend.web_permissions ON web_permission_id = permission_id WHERE web_user_id = id) p) as permissions FROM web_backend.web_users WHERE id = '" +
                  req.session.userID +
                  "' LIMIT 1",
                (err, data) => {
                  if (data && data.rowCount === 1) {
                    if (data.rows[0].permissions.some((p) => p.name === "admin") ||
                        data.rows[0].permissions.some((p) => p.name === "HR"))
                        {
                        let positionID = req.body.positionID
                        let computerModelName = req.body.computerModelName;

                        let updateQuery = `UPDATE organization.position_name SET computer_model_id = (SELECT computer_model_id FROM organization.computer_models WHERE computer_model_display_name = `
                        +SqlString.escape(computerModelName)+`) WHERE position_id = ` + SqlString.escape(positionID)

                        db.query(updateQuery,(err1,data1) => {
                            if (err1){
                                res.json({
                                    success: false,
                                    msg: "An error occurred while updating the computer model of the selected position from the HR interface - " + err1,
                                })
                            } else {
                                let ActionTracker = new Atrack()
                                ActionTracker.trackAction(
                                  "Updated computer model for the selected position from HR inteface.",
                                  updateQuery,
                                  "organization.position_name",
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
            })
        })
    }

    removeTrainingForPosition(app,db){
        app.post("/removeTrainingForPosition", (req,res) => {
            db.query(
                "SELECT *, (SELECT json_agg(p) FROM (SELECT web_permission_id as id, permission_name as name FROM web_backend.user_permissions JOIN web_backend.web_permissions ON web_permission_id = permission_id WHERE web_user_id = id) p) as permissions FROM web_backend.web_users WHERE id = '" +
                  req.session.userID +
                  "' LIMIT 1",
                (err, data) => {
                  if (data && data.rowCount === 1) {
                    if (data.rows[0].permissions.some((p) => p.name === "admin") ||
                        data.rows[0].permissions.some((p) => p.name === "HR"))
                        {
                        let positionID = req.body.positionID
                        let removeTraining = req.body.newTraining

                        let trainingQuery = ``

                        for (let i = 0; i < removeTraining.length; i++){
                            trainingQuery += `training_name = `+SqlString.escape(removeTraining[i].name)+` OR `
                        }

                        let deleteQuery = `DELETE FROM organization.required_training WHERE position_id = ` + SqlString.escape(positionID) + ` AND (`+trainingQuery.substring(0,trainingQuery.length-3)+`)`

                        console.log(deleteQuery)

                        db.query(deleteQuery, (err1,data1) => {
                            if (err1){
                                res.json({
                                    success: false,
                                    msg: "An error occurred while deleting the selected training for the selected position - " + err1,
                                })
                            } else {
                                let ActionTracker = new Atrack()
                                ActionTracker.trackAction(
                                  "Deleted selected training for the selected position from HR inteface.",
                                  deleteQuery,
                                  "organization.required_training",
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
            })
        })
    }

    addNewTrainingToPosition(app,db){
        app.post("/addNewTrainingToPosition", (req,res) => {
            db.query(
                "SELECT *, (SELECT json_agg(p) FROM (SELECT web_permission_id as id, permission_name as name FROM web_backend.user_permissions JOIN web_backend.web_permissions ON web_permission_id = permission_id WHERE web_user_id = id) p) as permissions FROM web_backend.web_users WHERE id = '" +
                  req.session.userID +
                  "' LIMIT 1",
                (err, data) => {
                  if (data && data.rowCount === 1) {
                    if (data.rows[0].permissions.some((p) => p.name === "admin") ||
                        data.rows[0].permissions.some((p) => p.name === "HR"))
                         {
                        let positionID = req.body.positionID
                        let newTraining = req.body.newTraining

                        let trainingQuery = ``

                        for (let i = 0; i < newTraining.length; i++){
                            trainingQuery += `(`+SqlString.escape(positionID)+`, `+SqlString.escape(newTraining[i].name)+`, 
                            `+SqlString.escape(newTraining[i].daysLeft)+`, `+SqlString.escape(newTraining[i].daysBeforeExpiry)+`), `
                        }

                        let insertQuery = `INSERT INTO organization.required_training (position_id, training_display_name, days_until_refresher_required, notification_days_before_expiry) VALUES `+
                        trainingQuery.substring(0,trainingQuery.length-2)

                        console.log(insertQuery)

                        db.query(insertQuery, (err1,data1) => {
                            if (err1){
                                res.json({
                                    success: false,
                                    msg: "An error occurred while inserting the new training for the selected position - " + err1,
                                })
                            } else {
                                let ActionTracker = new Atrack()
                                ActionTracker.trackAction(
                                  "Inserted new training for the selected position from HR inteface.",
                                  insertQuery,
                                  "organization.required_training",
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
            })
        })
    }

    savePositionResourcesRequired(app,db){
        app.post("/savePositionResourcesRequired", (req,res) => {
            db.query(
                "SELECT *, (SELECT json_agg(p) FROM (SELECT web_permission_id as id, permission_name as name FROM web_backend.user_permissions JOIN web_backend.web_permissions ON web_permission_id = permission_id WHERE web_user_id = id) p) as permissions FROM web_backend.web_users WHERE id = '" +
                  req.session.userID +
                  "' LIMIT 1",
                (err, data) => {
                  if (data && data.rowCount === 1) {
                    if (data.rows[0].permissions.some((p) => p.name === "admin") ||
                        data.rows[0].permissions.some((p) => p.name === "HR"))
                        {
                        let webexTeams = req.body.webexTeams
                        let webexMeetings = req.body.webexMeetings
                        let apAccess = req.body.apAccess
                        let netsuiteAdminLevelAccess = req.body.netsuiteAdminLevelAccess
                        let netsuiteWarehouseLevelAccess = req.body.netsuiteWarehouseLevelAccess
                        let microsoftOffice = req.body.microsoftOffice
                        let locker = req.body.locker
                        let voipUSBHeadset = req.body.voipUSBHeadset
                        let voipBluetoothEarpiece = req.body.voipBluetoothEarpiece
                        let voipPhone = req.body.voipPhone
                        let cellPhone = req.body.cellPhone
                        let numberOfMonitors = req.body.numberOfMonitors
                        let benchSpace = req.body.benchSpace
                        let cubicle = req.body.cubicle
                        let deSolderingTools = req.body.deSolderingTools
                        let handTools = req.body.handTools
                        let hotAirBlower = req.body.hotAirBlower
                        let magLight = req.body.magLight
                        let microscope = req.body.microscope
                        let solderingIron = req.body.solderingIron
                        let adobeCreativeCloud = req.body.adobeCreativeCloud
                        let adobeSign = req.body.adobeSign
                        let lucidChart = req.body.lucidChart
                        let computerModelId = req.body.computerModelId
                        let dockingStation = req.body.dockingStation
                        let microsoftO365BusinessPremium = req.body.microsoftO365BusinessPremium
                        let salesforce = req.body.salesforce                        
                        
                        let webexTeamsOriginal = req.body.webexTeamsOriginal
                        let webexMeetingsOriginal = req.body.webexMeetingsOriginal
                        let apAccessOriginal = req.body.apAccessOriginal
                        let netsuiteAdminLevelAccessOriginal = req.body.netsuiteAdminLevelAccessOriginal
                        let netsuiteWarehouseLevelAccessOriginal = req.body.netsuiteWarehouseLevelAccessOriginal
                        let microsoftOfficeOriginal = req.body.microsoftOfficeOriginal
                        let lockerOriginal = req.body.lockerOriginal
                        let voipUSBHeadsetOriginal = req.body.voipUSBHeadsetOriginal
                        let voipBluetoothEarpieceOriginal = req.body.voipBluetoothEarpieceOriginal
                        let voipPhoneOriginal = req.body.voipPhoneOriginal
                        let cellPhoneOriginal = req.body.cellPhoneOriginal
                        let numberOfMonitorsOriginal = req.body.numberOfMonitorsOriginal
                        let benchSpaceOriginal = req.body.benchSpaceOriginal
                        let cubicleOriginal = req.body.cubicleOriginal
                        let deSolderingToolsOriginal = req.body.deSolderingToolsOriginal
                        let handToolsOriginal = req.body.handToolsOriginal
                        let hotAirBlowerOriginal = req.body.hotAirBlowerOriginal
                        let magLightOriginal = req.body.magLightOriginal
                        let microscopeOriginal = req.body.microscopeOriginal
                        let solderingIronOriginal = req.body.solderingIronOriginal
                        let adobeCreativeCloudOriginal = req.body.adobeCreativeCloudOriginal
                        let adobeSignOriginal = req.body.adobeSignOriginal
                        let lucidChartOriginal = req.body.lucidChartOriginal
                        let computerModelIdOriginal = req.body.computerModelId
                        let dockingStationOriginal = req.body.dockingStationOriginal
                        let microsoftO365BusinessPremiumOriginal = req.body.microsoftO365BusinessPremiumOriginal
                        let salesforceOriginal = req.body.salesforceOriginal


                        let newRequiredResources = []
                        let newRequiredResourcesString = ``

                        if (webexTeamsOriginal === false && webexTeams === true){
                            newRequiredResources.push('Webex Teams')
                            newRequiredResourcesString += `- Webex Teams\n`
                        }
                        if (webexMeetingsOriginal === false && webexMeetings === true){
                            newRequiredResources.push('Webex Meetings')
                            newRequiredResourcesString += `- Webex Meetings\n`
                        }
                        if (apAccessOriginal === false && apAccess === true){
                            newRequiredResources.push('AP Access')
                            newRequiredResourcesString += `- AP Access\n`
                        }
                        if (netsuiteAdminLevelAccessOriginal === false && netsuiteAdminLevelAccess === true){
                            newRequiredResources.push('Netsuite Admin Level Access')
                            newRequiredResourcesString += `- Netsuite Admin Level Access\n`
                        }
                        if (netsuiteWarehouseLevelAccessOriginal === false && netsuiteWarehouseLevelAccess === true){
                            newRequiredResources.push('Netsuite Warehouse Level Access')
                            newRequiredResourcesString += `- Netsuite Warehouse Level Access\n`
                        }
                        if (microsoftOfficeOriginal === false && microsoftOffice === true){
                            newRequiredResources.push('Microsoft Office')
                            newRequiredResourcesString += `- Microsoft Office\n`
                        }
                        if (lockerOriginal === false && locker === true){
                            newRequiredResources.push('Locker')
                            newRequiredResourcesString += `- Locker\n`
                        }
                        if (voipUSBHeadsetOriginal === false && voipUSBHeadset === true){
                            newRequiredResources.push('VOIP USB Headset')
                            newRequiredResourcesString += `- VOIP USB Headset\n`
                        }
                        if (voipBluetoothEarpieceOriginal === false && voipBluetoothEarpiece === true){
                            newRequiredResources.push('VOIP Bluetooh Earpiece')
                            newRequiredResourcesString += `- VOIP Bluetooh Earpiece\n`
                        }
                        if (voipPhoneOriginal === false && voipPhone === true){
                            newRequiredResources.push('VOIP Phone')
                            newRequiredResourcesString += `- VOIP Phone\n`
                        }
                        if (cellPhoneOriginal === false && cellPhone === true){
                            newRequiredResources.push('Cell Phone')
                            newRequiredResourcesString += `- Cell Phone\n`
                        }
                        if (numberOfMonitorsOriginal != numberOfMonitors){
                            newRequiredResources.push('Number of Monitors')
                            newRequiredResourcesString += `- Number of Monitors\n`
                        }
                        if (benchSpaceOriginal === false && benchSpace === true){
                            newRequiredResources.push('Bench Space')
                            newRequiredResourcesString += `- Bench Space\n`
                        }
                        if (cubicleOriginal === false && cubicle === true){
                            newRequiredResources.push('Cubicle')
                            newRequiredResourcesString += `- Cubicle\n`
                        }
                        if (deSolderingToolsOriginal === false && deSolderingTools === true){
                            newRequiredResources.push('DE Soldering Tools')
                            newRequiredResourcesString += `- DE Soldering Tools\n`
                        }
                        if (handToolsOriginal === false && handTools === true){
                            newRequiredResources.push('Hand Tools')
                            newRequiredResourcesString += `- Hand Tools\n`
                        }
                        if (hotAirBlowerOriginal === false && hotAirBlower === true){
                            newRequiredResources.push('Hot Air Blower')
                            newRequiredResourcesString += `- Hot Air Blower\n`
                        }
                        if (magLightOriginal === false && magLight === true){
                            newRequiredResources.push('Mag Light')
                            newRequiredResourcesString += `- Mag Light\n`
                        }
                        if (microscopeOriginal === false && microscope === true){
                            newRequiredResources.push('Microscope')
                            newRequiredResourcesString += `- Microscope\n`
                        }
                        if (solderingIronOriginal === false && solderingIron === true){
                            newRequiredResources.push('Soldering Iron')
                            newRequiredResourcesString += `- Soldering Iron\n`
                        }
                        if (adobeCreativeCloudOriginal === false && adobeCreativeCloud === true){
                            newRequiredResources.push('Adobe Creative Cloud')
                            newRequiredResourcesString += `- Adobe Creative Cloud\n`
                        }
                        if (adobeSignOriginal === false && adobeSign === true){
                            newRequiredResources.push('Adobe Sign')
                            newRequiredResourcesString += `- Adobe Sign\n`
                        }
                        if (lucidChartOriginal === false && lucidChart === true){
                            newRequiredResources.push('Lucid Chart')
                            newRequiredResourcesString += `- Lucid Chart\n`
                        }
                        if (computerModelIdOriginal != computerModelId){
                            newRequiredResources.push('Computer Model')
                            newRequiredResourcesString += `- Computer Model\n`
                        }
                        if (dockingStationOriginal === false && dockingStation === true){
                            newRequiredResources.push('Docking Station')
                            newRequiredResourcesString += `- Docking Station\n`
                        }
                        if (microsoftO365BusinessPremiumOriginal === false && microsoftO365BusinessPremium === true){
                            newRequiredResources.push('Microsoft O365 Business Premium')
                            newRequiredResourcesString += `- Microsoft O365 Business Premium\n`
                        }
                        if (salesforceOriginal === false && salesforce === true){
                            newRequiredResources.push('Salesforce')
                            newRequiredResourcesString += `- Salesforce\n`
                        }


                        let positionID = req.body.positionID
                        let positionName = req.body.positionName

                        let countQuery = `SELECT COUNT(*) AS total FROM organization.resources_required_by_position WHERE position_id = ` + SqlString.escape(positionID)

                        db.query(countQuery, (err1,data1) => {
                            if (err1){
                                res.json({
                                    success: false,
                                    msg: "An error occurred while checking for a record containing the list of resources required by the position - " + err1,
                                })
                            } else {
                                if (data1.rows[0].total === '0'){
                                    let insertQuery = `INSERT INTO organization.resources_required_by_position VALUES (`+SqlString.escape(positionID)+`,`+webexTeams.toString()+`,
                                    `+webexMeetings.toString()+`,`+apAccess.toString()+`,`+netsuiteAdminLevelAccess.toString()+`,`+netsuiteWarehouseLevelAccess.toString()+`,
                                    `+microsoftOffice.toString()+`,`+locker.toString()+`,`+voipUSBHeadset.toString()+`,`+voipBluetoothEarpiece.toString()+`,`+voipPhone.toString()+`,
                                    `+cellPhone.toString()+`,`+numberOfMonitors.toString()+`,`+benchSpace.toString()+`,`+cubicle.toString()+`,
                                    `+deSolderingTools.toString()+`,`+handTools.toString()+`,`+hotAirBlower.toString()+`,`+magLight.toString()+`,`+microscope.toString()+`,
                                    `+solderingIron.toString()+`,`+adobeCreativeCloud.toString()+`,`+adobeSign.toString()+`,`+lucidChart.toString()+`,`+computerModelId.toString()+`,
                                    `+dockingStation.toString()+`, `+microsoftO365BusinessPremium.toString()+`,`+salesforce.toString()+`)`

                                    console.log(insertQuery)

                                    db.query(insertQuery, (err2,data2) => {
                                        if (err2){
                                            res.json({
                                                success: false,
                                                msg: "An error occurred while inserting a new list of required resources for the selected employee - " + err2,
                                            })
                                        } else {

                                            let employeesQuery = `SELECT CONCAT(first_name, ' ', last_name) AS name FROM organization.employees WHERE position_id = ` + SqlString.escape(positionID)
    
                                            db.query(employeesQuery, (err3,data3) => {
                                                if (err3){
                                                    res.json({
                                                        success: false,
                                                        msg:"An error occurred while querying the employees for the selected position - " + err3,
                                                    })
                                                } else {
                                                    let ActionTracker = new Atrack()
                                                    ActionTracker.trackAction(
                                                      "Inserted list of required resources for the selected position from HR inteface.",
                                                      insertQuery,
                                                      "organization.resources_required_by_position",
                                                      req.session.employeeID,
                                                      req.session.permissions
                                                    );
    
                                                    let empsString = ``
                                                    data3.rows.forEach(row => {
                                                        empsString += `- `+ row.name + `\n`
                                                    });
    
                                                    if (newRequiredResources.length > 0){
                                                        this.sendEmailToSubjectGroup(db, 
                                                          "HR Activity Notification",
                                                          `New Resources Assigned for Existing Position.  You are receiving this email because the following resources have been added to those required by the position of ${positionName}: \n\n` +
                                                          newRequiredResourcesString+
                                                          `\nHere are the list of employees with this positions:\n\n`+
                                                          empsString
                                                        );
                                                    }
            
                                                    res.json({
                                                        success: true,
                                                    })
                                                }
                                            })
                                        }
                                    })
                                } else {
                                    let updateQuery = `UPDATE organization.resources_required_by_position SET webex_teams = `+webexTeams.toString()+`, webex_meetings = 
                                    `+webexMeetings.toString()+`, ap_access = `+apAccess.toString()+`, netsuite_admin_level_access = `+netsuiteAdminLevelAccess.toString()+`, 
                                    netsuite_warehouse_level_access = `+netsuiteWarehouseLevelAccess.toString()+`, microsoft_office = `+microsoftOffice.toString()+`,
                                    locker = `+locker+`, voip_usb_headset = `+voipUSBHeadset.toString()+`, voip_bluetooth_earpiece = `+voipBluetoothEarpiece.toString()+`, 
                                    voip_phone = `+voipPhone.toString()+`, cell_phone = `+cellPhone.toString()+`, number_of_monitors = `+numberOfMonitors.toString()+`,
                                    bench_space = `+benchSpace.toString()+`, cubicle = `+cubicle.toString()+`, de_soldering_tools = `+deSolderingTools.toString()+`, 
                                    hand_tools = `+handTools.toString()+`, hot_air_blower = `+hotAirBlower.toString()+`, mag_light = `+magLight.toString()+`, 
                                    microscope = `+microscope.toString()+`, soldering_iron = `+solderingIron.toString()+`, adobe_creative_cloud = `+adobeCreativeCloud.toString()+`, 
                                    adobe_sign = `+adobeSign.toString()+`, lucidchart = `+lucidChart.toString()+`, computer_model_id = `+computerModelId.toString()+`,  
                                    docking_station = `+dockingStation.toString()+`, o365_business_premium = `+microsoftO365BusinessPremium.toString()+`, 
                                    salesforce = `+salesforce.toString()+` WHERE position_id = ` + SqlString.escape(positionID)

                                    db.query(updateQuery, (err2,data2) => {
                                        if (err2) {
                                            res.json({
                                                success: false,
                                                msg: "An error occurred while updating the list of required resources for the position - " + err2,
                                            })
                                        } else {

                                            let employeesQuery = `SELECT CONCAT(first_name, ' ', last_name) AS name FROM organization.employees WHERE position_id = ` + SqlString.escape(positionID)
    
                                            db.query(employeesQuery, (err3,data3) => {
                                                if (err3){
                                                    res.json({
                                                        success: false,
                                                        msg:"An error occurred while querying the employees for the selected position - " + err3,
                                                    })
                                                } else {
                                                    let ActionTracker = new Atrack()
                                                    ActionTracker.trackAction(
                                                      "Updated list of required resources for the selected position from HR inteface.",
                                                      updateQuery,
                                                      "organization.resources_required_by_position",
                                                      req.session.employeeID,
                                                      req.session.permissions
                                                    );
    
                                                    let empsString = ``
                                                    data3.rows.forEach(row => {
                                                        empsString += `- `+ row.name + `\n`
                                                    });
    
                                                    if (newRequiredResources.length > 0){
                                                        this.sendEmailToSubjectGroup(db,
                                                          "HR Activity Notification",
                                                          `New Resources Assigned for Existing Position.  You are receiving this email because the following resources have been added to those required by the position of ${positionName}: \n\n` +
                                                          newRequiredResourcesString+
                                                          `\nHere are the list of employees with this positions:\n\n`+
                                                          empsString
                                                        );
                                                    }
            
                                                    res.json({
                                                        success: true,
                                                    })
                                                }
                                            })
                                        }
                                    })
                                }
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
        })
    }

    uploadTrainingPDF(app, db) {
      app.post("/uploadTrainingPDF", (req, res) => {
        var path = url.parse(req.url, true);
        if (path.pathname.endsWith("uploadTrainingPDF")) {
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

                      let employeeID = fields.employeeID
                      let trainingID = fields.trainingID

                      let updateQuery = `UPDATE organization.employee_training_records SET certificate_oid = ` + SqlString.escape(oid) + ` WHERE employee_id = ` + SqlString.escape(employeeID) +
                      ` AND training_id = ` + SqlString.escape(trainingID)
  
                      db.query(
                        updateQuery,
                        (err, data) => {
                          if (err) {
                            console.log(err);
                          } else {
                            let ActionTracker = new Atrack()
                            ActionTracker.trackAction(
                              "Updated selected training record certificate.",
                              updateQuery,
                              "organization.employee_training_records",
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

    uploadSecurityPDF(app, db) {
      app.post("/uploadSecurityPDF", (req, res) => {
        var path = url.parse(req.url, true);
        if (path.pathname.endsWith("uploadSecurityPDF")) {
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

                      let employeeID = fields.employeeID
                      let securityLevelID = fields.securityLevelID

                      let updateQuery = `UPDATE organization.employee_security_records SET certificate_oid = ` + SqlString.escape(oid) + ` WHERE employee_id = ` + SqlString.escape(employeeID) +
                      ` AND security_level_id = ` + SqlString.escape(securityLevelID)
  
                      db.query(
                        updateQuery,
                        (err, data) => {
                          if (err) {
                            console.log(err);
                          } else {
                            let ActionTracker = new Atrack()
                            ActionTracker.trackAction(
                              "Updated selected security record certificate.",
                              updateQuery,
                              "organization.employee_security_records",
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

    deleteEmergencyContact(app,db){
        app.post("/deleteEmergencyContact", (req,res) => {
            let firstNameOriginal = req.body.firstNameOriginal
            let lastNameOriginal = req.body.lastNameOriginal
            let phoneOriginal = req.body.phoneOriginal
            let emailOriginal = req.body.emailOriginal
            let relationOriginal = req.body.relationOriginal

            let employeeID = req.body.employeeID

            let deleteQuery = `DELETE FROM organization.emergency_contacts WHERE employee_id=` + SqlString.escape(employeeID) + ` AND emergency_contact_first_name=` 
            + SqlString.escape(firstNameOriginal) + ` AND emergency_contact_last_name=` + SqlString.escape(lastNameOriginal)
            + ` AND emergency_contact_phone_number=` + SqlString.escape(phoneOriginal) + ` AND emergency_contact_email_address=` + SqlString.escape(emailOriginal) 
            + ` AND relationship_with_employee=` + SqlString.escape(relationOriginal)

            db.query(deleteQuery, (err,data) => {
                if (err){
                    res.json({
                        success: false,
                        msg: "An error occurred while deleting the selected emergency contact details from the HR interface - " + err,
                    })
                } else {
                    let ActionTracker = new Atrack()
                    ActionTracker.trackAction(
                      "Deleted selected emergency contact details for the current user employee from the HR interface.",
                      deleteQuery,
                      "organization.emergency_contacts",
                      req.session.employeeID,
                      req.session.permissions
                    );
                    res.json({
                        success: true,
                    })
                }
            })
        })
    }

    saveEmergencyContactUpdates(app,db){
        app.post("/saveEmergencyContactUpdates", (req,res) => {
            let firstNameOriginal = req.body.firstNameOriginal
            let lastNameOriginal = req.body.lastNameOriginal
            let phoneOriginal = req.body.phoneOriginal
            let emailOriginal = req.body.emailOriginal
            let relationOriginal = req.body.relationOriginal

            let firstName = req.body.firstName
            let lastName = req.body.lastName
            let phone = req.body.phone
            let email = req.body.email
            let relation = req.body.relation
            let employeeID = req.body.employeeID

            let updateQuery = `UPDATE organization.emergency_contacts SET emergency_contact_first_name=` + SqlString.escape(firstName) + `, emergency_contact_last_name=` + SqlString.escape(lastName) + `, 
            emergency_contact_phone_number=` + SqlString.escape(phone) + `, emergency_contact_email_address=` + SqlString.escape(email) + `, relationship_with_employee=` + SqlString.escape(relation) + ` WHERE 
            employee_id=` + SqlString.escape(employeeID) + ` AND emergency_contact_first_name=` + SqlString.escape(firstNameOriginal) + ` AND emergency_contact_last_name=` + SqlString.escape(lastNameOriginal)
            + ` AND emergency_contact_phone_number=` + SqlString.escape(phoneOriginal) + ` AND emergency_contact_email_address=` + SqlString.escape(emailOriginal) 
            + ` AND relationship_with_employee=` + SqlString.escape(relationOriginal)

            db.query(updateQuery, (err,data) => {
                if (err){
                    res.json({
                        success: false,
                        msg: "An error occurred while updating the selected emergency contact details from the HR interface - " + err,
                    })
                } else {
                    let ActionTracker = new Atrack()
                    ActionTracker.trackAction(
                      "Updated selected emergency contact details for the current user employee from the HR interface.",
                      updateQuery,
                      "organization.emergency_contacts",
                      req.session.employeeID,
                      req.session.permissions
                    );
                    res.json({
                        success: true,
                    })
                }
            })
        })
    }

    addNewEmergencyContact(app,db){
        app.post("/addNewEmergencyContact",(req,res) => {
            let firstName = req.body.firstName
            let lastName = req.body.lastName
            let phone = req.body.phone
            let email = req.body.email
            let relation = req.body.relation
            let employeeID = req.body.employeeID

            let insertQuery = `INSERT INTO organization.emergency_contacts VALUES (`+SqlString.escape(firstName)+
            `,`+SqlString.escape(lastName)+`,`+SqlString.escape(phone)+`,`+SqlString.escape(email)+`,`+
            SqlString.escape(employeeID)+`,`+SqlString.escape(relation)+`)`
            console.log(insertQuery)

            db.query(insertQuery, (err,data) => {
                if (err) {
                    res.json({
                        success: false,
                        msg: "An error occurred while inserting the new emergency contact details for the current user employee - " + err,
                    })
                } else {
                    let ActionTracker = new Atrack()
                    ActionTracker.trackAction(
                      "Inserted new emergency contact details for the current user employee from the HR interface.",
                      insertQuery,
                      "organization.emergency_contacts",
                      req.session.employeeID,
                      req.session.permissions
                    );
                    res.json({
                        success: true,
                    })
                }
            })
        })
    }

    getUserEmployeeBasicDetails(app,db){
        app.post("/getUserEmployeeBasicDetails", (req,res) => {

            let employeeID = -1;
            if (!isNaN(req.body.employeeID)) {
              employeeID = req.body.employeeID;
            }
            console.log(employeeID)

            let selectQuery = `SELECT row_to_json(emp) AS employee FROM (SELECT employee_id AS id, CONCAT (first_name, ' ', last_name) AS "fullName", first_name AS "firstName", last_name AS "lastName", work_email AS "workEmail", 
            phone AS "workPhone", personal_email AS "personalEmail", personal_phone AS "personalPhone", 

            (SELECT row_to_json(hA) AS "homeAddress" FROM (SELECT address_id AS id, suite AS suite, street_1 AS "street1", street_2 AS "street2", city AS city, state_province AS "stateProvince", country AS country, postal_code AS postal 
            FROM organization.addresses WHERE address_id = em.home_address_id AND address_type_id = 3) hA), 

            (SELECT json_agg(eCs) AS "emergencyContacts" FROM (SELECT CONCAT(emergency_contact_first_name, ' ', emergency_contact_last_name) AS "fullName", emergency_contact_first_name AS "firstName", 
            emergency_contact_last_name AS "lastName", emergency_contact_phone_number AS phone, emergency_contact_email_address AS email, relationship_with_employee AS relation FROM organization.emergency_contacts 
            WHERE employee_id = em.employee_id) eCs) 

            FROM organization.employees em WHERE employee_id = `+SqlString.escape(employeeID)+`) emp`

            db.query(selectQuery, (err,data) => {
                if (err) {
                    res.json({
                        success: false,
                        msg: "An error occurred while querying the current user's basic employee details - " + err,
                    })
                } else {
                    res.json({
                        success: true,
                        employee: data.rows[0].employee,
                    })
                }
            })
        })
    }

    getAllEmployeeStatuses(app,db){
        app.get("/getAllEmployeeStatuses",(req,res) => {
            let selectQuery = `SELECT json_agg(stats) AS "employeeStatuses" FROM (SELECT employee_status_name AS name FROM organization.employee_statuses) stats`

            db.query(selectQuery, (err,data) => {
                if (err){
                    res.json({
                        success: false,
                        msg: "An error occurred while querying the employee statuses - " + err,
                    })
                } else {
                    res.json({
                        success: true,
                        employeeStatuses: data.rows[0].employeeStatuses,
                    })
                }
            })
        })
    }

    getAllTrainingRecords(app,db){
        app.post("/getAllTrainingRecords", (req,res) => {

            let employees = [];
            if (!isNaN(req.body.employees)) {
              employees = req.body.employees;
            }

            let supervisorID = -1;
            if (!isNaN(req.body.supervisorID)) {
              supervisorID = req.body.supervisorID;
            }
            
            let selectQuery = `SELECT json_agg(tRs) AS "trainingRecords", (SELECT COUNT (*) FROM organization.employee_training_records WHERE employee_id IN (SELECT employee_id FROM organization.employees 
            WHERE supervisor_id::varchar ILIKE '%`+(supervisorID===-1?"":supervisorID)+`%') `

            if (employees.length > 0){
                selectQuery += `AND employee_id IN (SELECT employee_id FROM organization.employees WHERE `
                for (var i = 0; i < employees.length; i++){
                    selectQuery += `(first_name = `+SqlString.escape(employees[i].split(" ")[0])+` AND last_name = `+SqlString.escape(employees[i].split(" ")[1])+`) OR `
                }
                selectQuery = selectQuery.substring(0,employees.length-3)
                selectQuery += `)`
            }
            selectQuery += `) AS total FROM (SELECT last_completed::varchar AS "lastCompleted", grade_received AS grade, 
            (SELECT row_to_json(emp) AS employee FROM (SELECT CONCAT(first_name, ' ', last_name) AS "fullName", employee_id AS id FROM organization.employees WHERE employee_id = etrs.employee_id) emp), 
            (SELECT row_to_json(tR) AS record FROM (SELECT training_id AS id, training_display_name AS name, days_until_refresher_required AS "daysLeft", notification_days_before_expiry AS "daysBeforeExpiry", 
            (SELECT row_to_json(pos) AS position FROM (SELECT position_id AS id, position_name AS name, is_hourly AS "isHourly" 
            FROM organization.position_name WHERE position_id = rT.position_id) pos) FROM organization.required_training rT WHERE training_id = etrs.training_id) tR) FROM organization.employee_training_records etrs 
            WHERE employee_id IN (SELECT employee_id FROM organization.employees WHERE supervisor_id::varchar ILIKE '%`+(supervisorID===-1?"":supervisorID)+`%') `
    
            if (employees.length > 0){
                selectQuery += `AND employee_id IN (SELECT employee_id FROM organization.employees WHERE `
                for (var i = 0; i < employees.length; i++){
                    selectQuery += `(first_name = `+SqlString.escape(employees[i].split(" ")[0])+` AND last_name = `+SqlString.escape(employees[i].split(" ")[1])+`) OR `
                }
                selectQuery = selectQuery.substring(0,employees.length-3)
                selectQuery += `)`
            }
            selectQuery += `) tRs`

            console.log(selectQuery)

            db.query(selectQuery, (err,data) => {
                if (err) {
                    res.json({
                        success: false,
                        msg: "An error occurred while querying the filtered employee training records - " + err,
                    })
                } else {
                    res.json({
                        success: true,
                        trainingRecords: data.rows[0].trainingRecords,
                        total: data.rows[0].total,
                    })
                }
            })
        })
    }

    getAllTraining(app,db){
        app.post("/getAllTraining", (req,res) => {

            let positionName = req.body.positionName?req.body.positionName:""
            let selectQuery = `SELECT json_agg(tS) AS "trainingList" FROM (SELECT training_display_name AS name, days_until_refresher_required AS "daysLeft", notification_days_before_expiry AS "daysBeforeExpiry", 
            (SELECT row_to_json(pO) AS position FROM (SELECT position_id AS id, position_name AS name FROM organization.position_name WHERE position_id = rt.position_id) pO) 
            FROM organization.required_training rt WHERE position_id IN (SELECT position_id FROM organization.position_name WHERE position_name ILIKE '%`+positionName+`%' OR position_name ILIKE '%All Staff%') OR 
            position_id = 58) tS`
            console.log(selectQuery)

            db.query(selectQuery, (err,data) => {
                if (err) {
                    res.json({
                        success: false,
                        msg: "An error occurred while querying all available training for employees - " + err,
                    })
                } else {
                    res.json({
                        success: true,
                        trainingList: data.rows[0].trainingList,
                    })
                }
            })
        })
    }

    getPositionsWithDetails(app,db){
        app.get("/getPositionsWithDetails", (req,res) => {
            let selectQuery = `SELECT json_agg(pos) AS positions FROM (SELECT position_id AS id, position_name AS name, is_hourly AS "isHourly",  
            (SELECT row_to_json(bT) FROM (SELECT backup_type_id AS id, backup_type_display_name AS name FROM organization.backup_types WHERE backup_type_id = pn.backup_type_id) bT) AS "backupType", 
            (SELECT row_to_json(coM) FROM (SELECT computer_model_id AS id, computer_model_display_name AS name FROM organization.computer_models WHERE computer_model_id = pn.computer_model_id) coM) AS "compModel", 
            (SELECT json_agg(tRs) FROM (SELECT training_id AS id, training_display_name AS name, days_until_refresher_required AS "daysLeft", notification_days_before_expiry AS "daysBeforeExpiry" 
            FROM organization.required_training WHERE position_id = pn.position_id) tRs) AS "requiredTraining", 
            (SELECT row_to_json(res) FROM (SELECT * FROM organization.resources_required_by_position WHERE position_id = pn.position_id) res) AS "resourcesRequired" 
            FROM organization.position_name pn) pos`

            db.query(selectQuery, (err,data) => {
                if (err){
                    res.json({
                        success: false,
                        msg: "An error occurred while querying all positions and their details - " + err,
                    })
                } else {
                    res.json({
                        success: true,
                        positions: data.rows[0].positions,
                    })
                }
            })
        })
    }

    saveEmployeeTrainingRecord(app,db){
        app.post("/saveEmployeeTrainingRecord", (req,res) => {
            db.query(
                "SELECT *, (SELECT json_agg(p) FROM (SELECT web_permission_id as id, permission_name as name FROM web_backend.user_permissions JOIN web_backend.web_permissions ON web_permission_id = permission_id WHERE web_user_id = id) p) as permissions FROM web_backend.web_users WHERE id = '" +
                  req.session.userID +
                  "' LIMIT 1",
                (err, data) => {
                  if (data && data.rowCount === 1) {
                    if (data.rows[0].permissions.some((p) => p.name === "admin") ||
                        data.rows[0].permissions.some((p) => p.name === "HR"))
                        {
                        let employeeID = req.body.employeeID
                        let grade = req.body.trainingRecordGrade
                        let recordID = req.body.trainingRecordID
                        let recordName = req.body.trainingRecordName
                        let recordNameOriginal = req.body.trainingRecordNameOriginal
                        let positionID = req.body.trainingRecordPositionID

                        let lastCompleted
                        if (req.body.trainingRecordLastCompleted) {
                          lastCompleted = req.body.trainingRecordLastCompleted.split(".")[0].replace("T"," ");
                        }

                        let countQuery = `SELECT COUNT(*) AS total FROM organization.employee_training_records WHERE employee_id = ` + SqlString.escape(employeeID) + ` AND training_id = (SELECT training_id FROM 
                            organization.required_training WHERE training_display_name ILIKE '%` + recordNameOriginal.toString() + `%')`

                        db.query(countQuery, (err1,data1) => {
                            if (err1){
                                res.json({
                                    success: false,
                                    msg: "An error occurred while querying the total number of training records for the selected employee and training record - " + err1,
                                })
                            } else {
                                if (data1.rows[0].total === '1'){

                                    let updateQuery = `UPDATE organization.employee_training_records SET 
                                    last_completed = `+SqlString.escape(lastCompleted)+`, grade_received = `
                                    +SqlString.escape(grade)+`, training_id = (SELECT training_id FROM 
                                    organization.required_training WHERE training_display_name = ` 
                                    + SqlString.escape(recordName) + `) WHERE training_id = (SELECT training_id FROM 
                                    organization.required_training WHERE training_display_name = ` 
                                    + SqlString.escape(recordNameOriginal) + `) AND employee_id = ` + SqlString.escape(employeeID)
            
                                    db.query(updateQuery, (err2,data2) => {
                                        if (err2){
                                            res.json({
                                                success: false,
                                                msg: "An error occurred while updating the training record basic details of the selected employee from the HR interface - " + err2,
                                            })
                                        } else {
                                            let ActionTracker = new Atrack()
                                            ActionTracker.trackAction(
                                              "Updated selected employee training record basic details from HR interface",
                                              updateQuery,
                                              "organization.employee_training_records",
                                              req.session.employeeID,
                                              req.session.permissions
                                            );
                                            res.json({
                                                success: true,
                                            })
                                        }
                                    })
                                } else {
                                    let insertQuery = `INSERT INTO organization.employee_training_records (employee_id,training_id,last_completed`+(grade===""?"":`,grade_received`)+`) VALUES (`
                                    +SqlString.escape(employeeID)+`, (SELECT training_id FROM organization.required_training WHERE training_display_name = ` 
                                    + SqlString.escape(recordName) + `), `+SqlString.escape(lastCompleted)+(grade===""?"":`, `+SqlString.escape(grade))+`)`

                                    console.log(insertQuery)

                                    db.query(insertQuery, (err2,data2) => {
                                        if (err2){
                                            res.json({
                                                success: false,
                                                msg: "An error occurred while inserting the new employee training record - " + err2,
                                            })
                                        } else {
                                            let ActionTracker = new Atrack()
                                            ActionTracker.trackAction(
                                              "Inserted new employee training record basic details from HR interface",
                                              insertQuery,
                                              "organization.employee_training_records",
                                              req.session.employeeID,
                                              req.session.permissions
                                            );
                                            res.json({
                                                success: true,
                                            })
                                        }
                                    })
                                }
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
        })
    }

    getBackupTypes(app,db){
        app.get("/getBackupTypes", (req,res) => {

            let query = `SELECT json_agg(bTs) AS "backupTypes" FROM (SELECT backup_type_id AS id, backup_type_display_name AS name FROM organization.backup_types) bTs`

            db.query(query, (err,data) => {
                if (err){
                    res.json({
                        success: false,
                        msg: "An error occurred while querying all backup types - " + err
                    })
                } else {
                    res.json({
                        success: true,
                        backupTypes: data.rows[0].backupTypes,
                    })
                }
            })
        })
    }

     getAutoBotReports(app,db){
        app.get("/getAutoBotReports", (req,res) => {

            let query = `SELECT json_agg(aBr) AS "autobotReports" FROM (SELECT rrd.report_id AS id, rrd.report_name AS name, rrp.reporting_peroid_name AS reportingPeriod
                         FROM reporting.report_details rrd JOIN reporting.reporting_periods rrp ON rrp.Reporting_period_id = rrd.reporting_period_id) aBr`

            db.query(query, (err,data) => {
                if (err){
                    res.json({
                        success: false,
                        msg: "An error occurred while querying all report types - " + err
                    })
                } else {
                    res.json({
                        success: true,
                        autoBotReports: data.rows[0].autoBotReports,
                    })
                }
            })
        })
    }


    assignAutoBotReportsToEmployee(app,db){
        app.post("/assignAutoBotReportsToEmployee", (req,res) => {
            db.query(
                "SELECT *, (SELECT json_agg(p) FROM (SELECT web_permission_id as id, permission_name as name FROM web_backend.user_permissions JOIN web_backend.web_permissions ON web_permission_id = permission_id WHERE web_user_id = id) p) as permissions FROM web_backend.web_users WHERE id = '" +
                  req.session.userID +
                  "' LIMIT 1",
                (err, data) => {
                  if (data && (data.rowCount > 0) && 
                      (data.rows[0].permissions.some((p) => p.name === "admin") ||
                       data.rows[0].permissions.some((p) => p.name === "HR"))) 
                        {
                        let reportNames = req.body.reportNames;
                        let employeeId = req.body.employeeId;
                        if ((!isNaN(employeeId)) && (reportNames.length > 0)) 
                        {
                            let insertQuery = `INSERT INTO reporting.report_recipients (report_id, employee_id) VALUES `
                            reportNames.forEach((name, index) => {
                                if (index > 0)
                                {
                                    insertQuery = insertQuery + `, `
                                }
                                insertQuery = insertQuery + `((SELECT report_id FROM reporting.report_details WHERE report_name = ` + SqlString.escape(name) + `),` + SqlString.escape(employeeId) + `)`
                            })
                                
                            console.log(insertQuery)

                            db.query(insertQuery, (err,data) => {
                                if (err) {
                                    res.json({
                                        success: false,
                                        msg: "An error occurred while inserting the new report assignment for employee - " + err,
                                    })
                                } else {
                                    let ActionTracker = new Atrack()
                                    ActionTracker.trackAction(
                                      "Inserted new report assignment for employee from the HR interface.",
                                      insertQuery,
                                      "reporting.report_recipients",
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
                               msg: "Not a valid report array or employee id. Employee Id: " + SqlString.escape(employeeId) + " Report Names: " + SqlString.escape(reportNames)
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
        })
    }

    deleteAutoBotReportAssignments(app,db){
        app.post("/deleteAutoBotReportAssignments",(req,res) => {
            db.query(
                "SELECT *, (SELECT json_agg(p) FROM (SELECT web_permission_id as id, permission_name as name FROM web_backend.user_permissions JOIN web_backend.web_permissions ON web_permission_id = permission_id WHERE web_user_id = id) p) as permissions FROM web_backend.web_users WHERE id = '" +
                  req.session.userID +
                  "' LIMIT 1",
                (err, data) => {
                  if (data && (data.rowCount > 0) && 
                      (data.rows[0].permissions.some((p) => p.name === "admin") ||
                       data.rows[0].permissions.some((p) => p.name === "HR"))) 
                        {
                        let reportNames = req.body.reportNames;
                        let employeeId = req.body.employeeId;
                        if ((!isNaN(employeeId)) && (reportNames.length > 0)) 
                        {
                            let deleteQuery = `DELETE FROM reporting.report_recipients WHERE employee_id =  ` + SqlString.escape(employeeId) + ` AND report_id IN (`
                            reportNames.forEach((name, index) => {
                                deleteQuery = deleteQuery + `(SELECT report_id FROM reporting.report_details WHERE report_name = ` + SqlString.escape(name) + `)`
                                if ((index + 1) < reportNames.length)
                                {
                                    deleteQuery = deleteQuery + `, `
                                }
                            })
                            deleteQuery = deleteQuery + `)`
                                
                            console.log(deleteQuery)

                            db.query(deleteQuery, (err,data) => {
                                if (err) {
                                    res.json({
                                        success: false,
                                        msg: "An error occurred while removing report assignments from employee - " + err,
                                    })
                                } else {
                                    let ActionTracker = new Atrack()
                                    ActionTracker.trackAction(
                                      "Removed report assignments from employee in the HR interface.",
                                      deleteQuery,
                                      "reporting.report_recipients",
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
                               msg: "Not a valid report array or employee id. Employee Id: " + SqlString.escape(employeeId) + " Report Names: " + SqlString.escape(reportNames)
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
        })
    }

    saveEmployeeSecurityRecord(app,db){
        app.post("/saveEmployeeSecurityRecord", (req,res) => {
            db.query(
                "SELECT *, (SELECT json_agg(p) FROM (SELECT web_permission_id as id, permission_name as name FROM web_backend.user_permissions JOIN web_backend.web_permissions ON web_permission_id = permission_id WHERE web_user_id = id) p) as permissions FROM web_backend.web_users WHERE id = '" +
                  req.session.userID +
                  "' LIMIT 1",
                (err, data) => {
                  if (data && data.rowCount === 1) {
                    if (data.rows[0].permissions.some((p) => p.name === "admin") ||
                        data.rows[0].permissions.some((p) => p.name === "HR")) 
                        {
                        let employeeID = req.body.employeeID
                        let securityLevel = req.body.securityLevel
                        let securityLevelId = req.body.securityLevelId
                        let expiryDate
                        let securityReference = req.body.securityReference
                        if (req.body.expiryDate) {
                          expiryDate = req.body.expiryDate.split(".")[0].replace("T"," ");
                        }

                        let countQuery = `SELECT COUNT(*) AS total FROM organization.employee_security_records WHERE employee_id = ` + SqlString.escape(employeeID) + ` AND security_level_id = ` + SqlString.escape(securityLevelId)

                        db.query(countQuery, (err1,data1) => {
                            if (err1){
                                res.json({
                                    success: false,
                                    msg: "An error occurred while querying the number of security records for the selected emploeye and security level - " + err1,
                                })
                            } else {
                                if (data1.rows[0].total > 0){
                                    let updateQuery = `UPDATE organization.employee_security_records SET security_level_id = 
                                    (SELECT security_level_id FROM organization.employee_security_levels WHERE security_level_display_name = `+SqlString.escape(securityLevel)+`), 
                                    security_reference = `+SqlString.escape(securityReference)+` WHERE security_level_id = ` + SqlString.escape(securityLevelId) + 
                                    ` AND employee_id = ` + SqlString.escape(employeeID)
            
                                    db.query(updateQuery, (err2,data2) => {
                                        if (err2){
                                            res.json({
                                                success: false,
                                                msg: "An error occurred while updating the selected security record of the selected employee from the HR interface - " + err2,
                                            })
                                        } else {
                                            let ActionTracker = new Atrack()
                                            ActionTracker.trackAction(
                                              "Updated selected employee security record details from HR interface",
                                              updateQuery,
                                              "organization.employee_security_records",
                                              req.session.employeeID,
                                              req.session.permissions
                                            );
                                            res.json({
                                                success: true,
                                            })
                                        }
                                    })
                                } else {
                                    let insertQuery = `INSERT INTO organization.employee_security_records VALUES (`+ SqlString.escape(employeeID)+`, (SELECT security_level_id FROM organization.employee_security_levels 
                                        WHERE security_level_display_name = `+SqlString.escape(securityLevel)+`), `+SqlString.escape(expiryDate)+`, `+SqlString.escape(securityReference)+`)`
            
                                    db.query(insertQuery, (err2,data2) => {
                                        if (err2){
                                            res.json({
                                                success: false,
                                                msg: "An error occurred while inserting the new security record of the selected employee from the HR interface - " + err2,
                                            })
                                        } else {
                                            let ActionTracker = new Atrack()
                                            ActionTracker.trackAction(
                                              "Inserted new employee security record details from HR interface",
                                              insertQuery,
                                              "organization.employee_security_records",
                                              req.session.employeeID,
                                              req.session.permissions
                                            );
                                            res.json({
                                                success: true,
                                            })
                                        }
                                    })
                                }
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
        })
    }

    getEmployeeSecurityLevels(app,db){
        app.get("/getEmployeeSecurityLevels", (req,res) => {

            let query = `SELECT json_agg(sLs) AS "securityLevels" FROM (SELECT security_level_id AS id, security_level_display_name AS name FROM organization.employee_security_levels) sLs`

            db.query(query, (err,data) => {
                if (err){
                    res.json({
                        success: false,
                        msg: "An error occurred while querying all employee security levels - " + err
                    })
                } else {
                    res.json({
                        success: true,
                        securityLevels: data.rows[0].securityLevels,
                    })
                }
            })
        })
    }

    getCompModels(app,db){
        app.get("/getCompModels", (req,res) => {

            let query = `SELECT json_agg(coMs) AS "compModels" FROM (SELECT resource_type_id AS id, resource_display_description AS name FROM organization.material_resource_types WHERE group_id = 4) coMs`

            db.query(query, (err,data) => {
                if (err){
                    res.json({
                        success: false,
                        msg: "An error occurred while querying all computer models - " + err
                    })
                } else {
                    res.json({
                        success: true,
                        computerModels: data.rows[0].compModels,
                    })
                }
            })
        })
    }

    getVoipPhoneModels(app,db){
        app.get("/getVoipPhoneModels", (req,res) => {

            let query = `SELECT json_agg(vPs) AS "voipPhoneModels" FROM (SELECT resource_type_id AS id, resource_display_description AS name FROM organization.material_resource_types WHERE group_id = 4) vPs`

            db.query(query, (err,data) => {
                if (err){
                    res.json({
                        success: false,
                        msg: "An error occurred while querying all voip phone models - " + err
                    })
                } else {
                    res.json({
                        success: true,
                        voipPhoneModels: data.rows[0].voipPhoneModels,
                    })
                }
            })
        })
    }

    getCellPhoneModels(app,db){
        app.get("/getCellPhoneModels", (req,res) => {

            let query = `SELECT json_agg(cMs) AS "cellPhoneModels" FROM (SELECT resource_type_id AS id, resource_display_description AS name FROM organization.material_resource_types WHERE group_id = 2) cMs`

            db.query(query, (err,data) => {
                if (err){
                    res.json({
                        success: false,
                        msg: "An error occurred while querying all cell phone models - " + err
                    })
                } else {
                    res.json({
                        success: true,
                        cellPhoneModels: data.rows[0].cellPhoneModels,
                    })
                }
            })
        })
    }

    getSupervisors(app,db){
        app.get("/getSupervisors", (req,res) => {
            let searchQuery = `SELECT json_agg(supervisors) AS supervisors FROM (SELECT DISTINCT ON (supervisor_id) supervisor_id AS id, 
            (SELECT CONCAT(first_name,' ',last_name) AS name FROM organization.employees WHERE employee_id=sup.supervisor_id) 
            FROM organization.employees sup) supervisors`
            console.log(searchQuery)
            db.query(searchQuery, (err,data) => {
                if (err) {
                    res.json({
                        success: false,
                        msg: "An error occurred while querying all the supervisors - " + err,
                    })
                } else if (data.rowCount > 0) {
                    res.json({
                        success: true,
                        supervisors: data.rows[0].supervisors,
                    })
                } else {
                    res.json({
                        success: false,
                        msg: "There are no listed supervisors in the database.",
                    })
                }
            })
        })
    }

    addNewEmployee(app,db){
        app.post("/addNewEmployee", (req,res) => {
            db.query(
                "SELECT *, (SELECT json_agg(p) FROM (SELECT web_permission_id as id, permission_name as name FROM web_backend.user_permissions JOIN web_backend.web_permissions ON web_permission_id = permission_id WHERE web_user_id = id) p) as permissions FROM web_backend.web_users WHERE id = '" +
                  req.session.userID +
                  "' LIMIT 1",
                (err, data) => {
                  if (data && data.rowCount === 1) {
                    if (data.rows[0].permissions.some((p) => p.name === "admin") ||
                        data.rows[0].permissions.some((p) => p.name === "HR"))
                        {
                        let firstName = req.body.firstName
                        let lastName = req.body.lastName
                        let statusName = req.body.statusName
                        let departmentName = req.body.departmentName
                        let supervisorName = req.body.supervisorName
                        let positionName = req.body.positionName
                        let locationName = req.body.locationName
                        let workEmail = req.body.workEmail
                        let workPhone = req.body.workPhone
                        let personalEmail = req.body.personalEmail
                        let personalPhone = req.body.personalPhone
                        let paidTimeOff = req.body.paidTimeOff
                        let suite = req.body.suite
                        let street1 = req.body.street1
                        let street2 = req.body.street2
                        let city = req.body.city
                        let stateProvince = req.body.stateProvince
                        let country = req.body.country
                        let postalCode = req.body.postalCode
                        let startDateEntry = "";
                        if (req.body.startDate) {
                          startDateEntry = req.body.startDate.split(".")[0].replace("T"," ");
                        }
                        
                        let insertAddressQuery = `INSERT INTO organization.addresses (`+(suite===""?``:` suite,`)+` street_1,`+(street2===""?``:` street_2,`)+` city, state_province, country, 
                        postal_code, entity_id, address_type_id, address_status_id) VALUES (`+(suite===""?``:(SqlString.escape(suite) + `, `))+SqlString.escape(street1)+`, 
                        `+(street2===""?``:(SqlString.escape(street2) + `, `)) + SqlString.escape(city)+`, `+SqlString.escape(stateProvince)+`, `+SqlString.escape(country)+`, `+SqlString.escape(postalCode)+`, 
                        `+SqlString.escape(employeeID)+`, 3, 1) RETURNING address_id`

                        db.query(insertAddressQuery, (err1,data1) => {
                            if (err1){
                                res.json({
                                    success: false,
                                    msg: "An error occurred while inserting new employee address - " + err1,
                                })
                            } else {
                                let addressID = data1.rows[0].address_id

                                let insertEmployeeQuery = `INSERT INTO organization.employees (
                                    position_id, first_name, last_name, department_id, supervisor_id, employee_status_id, home_address_id, work_email,`+(workPhone===""?``:` phone,`)+` location_id,
                                `+(personalEmail===""?``:` personal_email,`)+(personalPhone===""?``:` personal_phone,`)+` start_date
                                ) VALUES (
                                    (SELECT position_id FROM organization.position_name WHERE position_name = `+
                                SqlString.escape(positionName)+`), `+SqlString.escape(firstName)+`, `+SqlString.escape(lastName)+`, (SELECT department_id FROM organization.departments WHERE department_name = `+
                                SqlString.escape(departmentName)+`), (SELECT employee_id FROM organization.employees WHERE first_name ILIKE `+SqlString.escape(supervisorName.split(" ")[0])+` AND last_name ILIKE `+
                                SqlString.escape(supervisorName.split(" ")[1])+`), (SELECT employee_status_id FROM organization.employee_statuses WHERE employee_status_name = ` + SqlString.escape(statusName) + `), `
                                +SqlString.escape(addressID)+`, `+SqlString.escape(workEmail)+`, `+(workPhone===""?``:(SqlString.escape(workPhone) + `, `))+
                                `(SELECT location_id FROM organization.employees WHERE location_name = `+SqlString.escape(locationName)+`), `+(personalEmail===""?``:(SqlString.escape(personalEmail) + `, `))+
                                (personalPhone===""?``:(SqlString.escape(personalPhone) + `, `))+ SqlString.escape(startDateEntry) + `) RETURNING employee_id`

                                db.query(insertEmployeeQuery, (err2,data2) => {
                                    if (err2){
                                        res.json({
                                            success: false,
                                            msg: "An error occurred while inserting new employee basic details - " + err2,
                                        })
                                    } else {
                                        let ActionTracker = new Atrack()
                                        ActionTracker.trackAction(
                                          "Inserted new home address for new employee from HR interface",
                                          insertAddressQuery,
                                          "organization.addresses",
                                          req.session.employeeID,
                                          req.session.permissions
                                        );
                                        ActionTracker.trackAction(
                                          "Inserted new employee from HR interface",
                                          insertEmployeeQuery,
                                          "organization.employees",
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
                }
            })
        })
    }

    removeThisEmployee(app,db){
        app.post("/removeThisEmployee", (req,res) => {
            db.query(
                "SELECT *, (SELECT json_agg(p) FROM (SELECT web_permission_id as id, permission_name as name FROM web_backend.user_permissions JOIN web_backend.web_permissions ON web_permission_id = permission_id WHERE web_user_id = id) p) as permissions FROM web_backend.web_users WHERE id = '" +
                  req.session.userID +
                  "' LIMIT 1",
                (err, data) => {
                  if (data && data.rowCount === 1) {
                    if (data.rows[0].permissions.some((p) => p.name === "admin") ||
                        data.rows[0].permissions.some((p) => p.name === "HR")) 
                        {
                        let employeeID = req.body.employeeID
                        let addressID = req.body.addressID
                        let employeeStatusID = 18;
                        if (!isNaN(req.body.pageIndex)) {
                            employeeStatusID = req.body.employeeStatusID;
                        } 
                        let endDateEntry = "";
                        if (req.body.endDate) {
                          endDateEntry = req.body.endDate.split(".")[0].replace("T"," ");
                        }

                        let deleteEmployeeReportingQuery = `DELETE FROM reporting.report_recipients WHERE employee_id = ` + SqlString.escape(employeeID)

                        db.query(deleteEmployeeReportingQuery, (err1,data1) => {
                            if (err1){
                                res.json({
                                    success: false,
                                    msg: "An error occurred while deleting the selected employee reports - " + err1,
                                })
                            } else {
                                let deleteEmployeeAddressQuery = `DELETE FROM organization.addresses WHERE address_id = ` + SqlString.escape(addressID)

                                db.query(deleteEmployeeAddressQuery, (err1,data1) => {
                                    if (err1){
                                        res.json({
                                            success: false,
                                            msg: "An error occurred while deleting the selected employee address - " + err1,
                                        })
                                    } else {
                                        let deleteEmployeeEmergencyContactQuery = `DELETE FROM organization.emergency_contacts WHERE employee_id = ` + SqlString.escape(employeeID)

                                        db.query(deleteEmployeeEmergencyContactQuery, (err2,data2) => {
                                            if (err2){
                                                res.json({
                                                    success: false,
                                                    msg: "An error occurred while deleting the selected employee emergency contact - " + err2,
                                                })
                                            } else {
                                                let deleteEmployeeQuery = `UPDATE organization.employees SET employee_status_id = ` + SqlString.escape(employeeStatusID) + 
                                                   `, end_date = ` + SqlString.escape(endDateEntry) + ` WHERE employee_id = ` + SqlString.escape(employeeID)

                                                db.query(deleteEmployeeQuery, (err3, data3) => {
                                                    if (err3){
                                                        res.json({
                                                            success: false,
                                                            msg: "An error occurred while deleting the selected employee basic details - " + err3,
                                                        })
                                                    } else {
                                                        let ActionTracker = new Atrack()
                                                        ActionTracker.trackAction(
                                                          "Deleted reporting for selected employee from HR interface.",
                                                          deleteEmployeeReportingQuery,
                                                          "reporting.report_recipients",
                                                          req.session.employeeID,
                                                          req.session.permissions
                                                        );
                                                        ActionTracker.trackAction(
                                                          "Deleted home address of selected employee from HR inteface.",
                                                          deleteEmployeeAddressQuery,
                                                          "organization.addresses",
                                                          req.session.employeeID,
                                                          req.session.permissions
                                                        );
                                                        ActionTracker.trackAction(
                                                          "Deleted emergency of selected employee from HR inteface.",
                                                          deleteEmployeeEmergencyContactQuery,
                                                          "organization.emergency_contacts",
                                                          req.session.employeeID,
                                                          req.session.permissions
                                                        );
                                                        ActionTracker.trackAction(
                                                          "Deleted selected employee from HR inteface.",
                                                          deleteEmployeeQuery,
                                                          "organization.employees",
                                                          req.session.employeeID,
                                                          req.session.permissions
                                                        );                                                
                                                    }
                                                })
                                            }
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
                }
            })
        })
    }

    updateEmployeeResourcesAssigned(app,db){
        app.post("/updateEmployeeResourcesAssigned", (req,res) => {
            db.query(
                "SELECT *, (SELECT json_agg(p) FROM (SELECT web_permission_id as id, permission_name as name FROM web_backend.user_permissions JOIN web_backend.web_permissions ON web_permission_id = permission_id WHERE web_user_id = id) p) as permissions FROM web_backend.web_users WHERE id = '" +
                  req.session.userID +
                  "' LIMIT 1",
                (err, data) => {
                  if (data && data.rowCount === 1) {
                    if (data.rows[0].permissions.some((p) => p.name === "admin") ||
                        data.rows[0].permissions.some((p) => p.name === "HR"))
                        {
                        let webexTeams = req.body.webexTeams
                        let webexMeetings = req.body.webexMeetings
                        let apAccess = req.body.apAccess
                        let netsuiteAdminLevelAccess = req.body.netsuiteAdminLevelAccess
                        let netsuiteWarehouseLevelAccess = req.body.netsuiteWarehouseLevelAccess
                        let lockerNumber = req.body.lockerNumber
                        let assignedLockerCombination = req.body.assignedLockerCombination
                        let voipUSBHeadset = req.body.voipUSBHeadset
                        let voipBluetoothEarpiece = req.body.voipBluetoothEarpiece
                        let voipPhoneSerialNumber = req.body.voipPhoneSerialNumber
                        let voipPhoneModelId = req.body.voipPhoneModelId
                        let cellPhoneSerialNumber = req.body.cellPhoneSerialNumber
                        let cellPhoneModelId = req.body.cellPhoneModelId
                        let cellPhoneAssignedDate = req.body.cellPhoneAssignedDate
                        let dockingStationSerial = req.body.dockingStationSerial
                        let numberOfMonitors = req.body.numberOfMonitors
                        let badgeNumber = req.body.badgeNumber
                        let benchLocation = req.body.benchLocation
                        let cubicleLocation = req.body.cubicleLocation
                        let adobeCreativeCloud = req.body.adobeCreativeCloud
                        let adobeSign = req.body.adobeSign
                        let lucidChart = req.body.lucidChart
                        let computerSerialNumber = req.body.computerSerialNumber
                        let computerModelId = req.body.computerModelId
                        let computerAssignedDate = req.body.computerAssignedDate
                        let microsoftO365BusinessPremium = req.body.microsoftO365BusinessPremium
                        let salesforce = req.body.salesforce

                        let employeeID = req.body.employeeID
                        let statusName = req.body.statusName
                        let originalStatusName = req.body.originalStatusName
                        let lastName = req.body.lastName
                        let firstName = req.body.firstName

                        let countQuery = `SELECT COUNT(*) AS total FROM organization.employee_assigned_resources WHERE employee_id = ` + SqlString.escape(employeeID)

                        db.query(countQuery, (err1,data1) => {
                            if (err1) {
                                res.json({
                                    success: false,
                                    msg: "An error occurred while counting the number of resources assigned records for the selected employee - " + err1,
                                })
                            } else if (data1.rowCount === 1) {
                                let updateQuery = `UPDATE organization.employee_assigned_resources SET 
                                webex_teams=` + SqlString.escape(webexTeams) + `, webex_meetings=` + SqlString.escape(webexMeetings) + `, ap_access=` + SqlString.escape(apAccess) + `, 
                                netsuite_full_license=` + SqlString.escape(netsuiteAdminLevelAccess) + `, netsuite_warehouse_license=` + SqlString.escape(netsuiteWarehouseLevelAccess) + `, 
                                locker_number=` + SqlString.escape(lockerNumber) + `, assigned_locker_combination=` + SqlString.escape(assignedLockerCombination) + `, 
                                voip_usb_headset=` + SqlString.escape(voipUSBHeadset) + `, voip_bluetooth_earpiece=` + SqlString.escape(voipBluetoothEarpiece) + `, 
                                voip_phone_serial_number=` + SqlString.escape(voipPhoneSerialNumber) + `, voip_phone_model_id=` + SqlString.escape(voipPhoneModelId) + `,
                                cell_phone_serial_number=` + SqlString.escape(cellPhoneSerialNumber) + `, cell_phone_model_id=` + SqlString.escape(cellPhoneModelId) + `, 
                                cell_phone_assigned_date=` + SqlString.escape(cellPhoneAssignedDate) + `, docking_station_serial=` + SqlString.escape(dockingStationSerial) + `,
                                number_of_monitors=` + SqlString.escape(numberOfMonitors) + `, computer_serial_number=` + SqlString.escape(computerSerialNumber) + `,
                                computer_model_id=` + SqlString.escape(computerModelId) + `, computer_assigned_date=` + SqlString.escape(computerAssignedDate) + `, 
                                badge_number=` + SqlString.escape(badgeNumber) + `, bench_location=` + SqlString.escape(benchLocation) + `, 
                                cubicle_location=` + SqlString.escape(cubicleLocation) + `, lucidchart=` + SqlString.escape(lucidChart) + `, 
                                adobe_creative_cloud=` + SqlString.escape(adobeCreativeCloud) + `, adobe_sign=` + SqlString.escape(adobeSign) + `, 
                                o365_business_premium=` + SqlString.escape(microsoftO365BusinessPremium) + `, salesforce=` + SqlString.escape(salesforce) + ` 
                                WHERE employee_id=` + SqlString.escape(employeeID)

                                db.query(updateQuery, (err2,data2) => {
                                    if (err2) {
                                        res.json({
                                            success: false,
                                            msg: "An error occurred while updating the selected employee's list of assigned resources - " + err2,
                                        })
                                    } else {
                                        let ActionTracker = new Atrack()
                                        ActionTracker.trackAction(
                                          "Updated list of assigned resources for the selected employee from HR inteface.",
                                          updateQuery,
                                          "organization.employee_assigned_resources",
                                          req.session.employeeID,
                                          req.session.permissions
                                        );
                                        
                                        if (statusName === "Resigned" && originalStatusName !== "Resigned"){
                                            this.sendEmailToSubjectGroup(db,
                                              "HR Activity Notification",
                                              "Employee Resignation Notification.  You are receiving this email because the status of the following employee has been updated to 'Resigned': \n\n" +
                                              `${firstName} ${lastName}\n\n` +
                                              `Please reclaim or free up the following resources that were assigned to the employee:\n\n`+
                                              webexTeams===true?`- Webex Teams\n`:""+
                                              webexMeetings===true?`- Webex Meetings\n`:""+
                                              apAccess===true?`- AP Access\n`:""+
                                              netsuiteAdminLevelAccess===true?`- Netsuite Admin Level Access\n`:""+
                                              netsuiteWarehouseLevelAccess===true?`- Netsuite Warhouse Level Access\n`:""+
                                              voipUSBHeadset===true?`- VOIP USB Headset\n`:""+
                                              voipBluetoothEarpiece===true?`- VOIP Bluetooh Earpiece\n`:""+
                                              voipPhoneSerialNumber!=='N/A'?`- VOIP Phone Serial: ${voipPhoneSerialNumber}\n`:""+
                                              cellPhoneSerialNumber!=='N/A'?`- Cell Phone Serial: ${cellPhoneSerialNumber}\n`:""+
                                              numberOfMonitors>0?`- Number of Monitors: ${numberOfMonitors}\n`:""+
                                              adobeCreativeCloud===true?`- Adobe Creative Cloud\n`:""+
                                              adobeSign===true?`- Adobe Sign\n`:""+
                                              lucidChart===true?`- Lucid Chart\n`:""+
                                              computerModelId!==6?`- Computer Model: ${computerModelId}\n`:""+
                                              dockingStationSerial!=='N/A'?`- Docking Station Serial: ${dockingStationSerial}\n`:""+
                                              microsoftO365BusinessPremium===true?`- Microsoft O365 Business Premium\n`:""+
                                              salesforce===true?`- Salesforce\n`:""

                                            );
                                        }
                                        res.json({
                                            success: true,
                                        })
                                    }
                                })
                            } else if (data1.rowCount === 0) {
                                    let insertQuery = `INSERT INTO organization.employee_assigned_resources VALUES (`+SqlString.escape(employeeID)+`, `+
                                    SqlString.escape(cellPhoneSerialNumber)+`, 
                                    (SELECT resource_type_id FROM organization.material_resource_types WHERE resource_display_description = `+ SqlString.escape(cellPhoneModelId) +` ), `+
                                    SqlString.escape(voipPhoneSerialNumber)+`, 
                                    (SELECT resource_type_id FROM organization.material_resource_types WHERE resource_display_description = `+SqlString.escape(voipPhoneModelId)+` ), `+
                                    SqlString.escape(computerSerialNumber)+`, 
                                    (SELECT resource_type_id FROM organization.material_resource_types WHERE resource_display_description = `+SqlString.escape(computerModelId)+`) `+
                                    numberOfMonitors!==""?(", " + SqlString.escape(numberOfMonitors)):", 0" +
                                    lockerNumber!==""?(", " + SqlString.escape(lockerNumber)):", 'N/A'" +
                                    assignedLockerCombination!==""?(", " + SqlString.escape(assignedLockerCombination)):", 'N/A'" +
                                    badgeNumber!==""?(", " + SqlString.escape(badgeNumber)):", 'N/A'" +
                                    benchLocation!==""?(", " + SqlString.escape(benchLocation)):", 'N/A'" +
                                    cubicleLocation!==""?(", " + SqlString.escape(cubicleLocation)):", 'N/A'" +
                                    computerAssignedDate!==""?(", " + SqlString.escape(computerAssignedDate)):", '1900-01-01'" +
                                    cellPhoneAssignedDate!==""?(", " + SqlString.escape(cellPhoneAssignedDate)):", '1900-01-01'" +
                                    dockingStationSerial!==""?(", " + SqlString.escape(dockingStationSerial)):", '0'" +
                                    lucidChart!==""?(", " + SqlString.escape(lucidChart)):", false" +
                                    adobeSign!==""?(", " + SqlString.escape(adobeSign)):", false" +
                                    adobeCreativeCloud!==""?(", " + SqlString.escape(adobeCreativeCloud)):", false" +
                                    webexTeams!==""?(", " + SqlString.escape(webexTeams)):", false" +
                                    webexMeetings!==""?(", " + SqlString.escape(webexMeetings)):", false" +
                                    apAccess!==""?(", " + SqlString.escape(apAccess)):", false" +
                                    microsoftO365BusinessPremium!==""?(", " + SqlString.escape(microsoftO365BusinessPremium)):", false" +
                                    voipUSBHeadset!==""?(", " + SqlString.escape(voipUSBHeadset)):", false" +
                                    voipBluetoothEarpiece!==""?(", " + SqlString.escape(voipBluetoothEarpiece)):", false" +
                                    netsuiteAdminLevelAccess!==""?(", " + SqlString.escape(netsuiteAdminLevelAccess)):", false" +
                                    netsuiteWarehouseLevelAccess!==""?(", " + SqlString.escape(netsuiteWarehouseLevelAccess)):", false" +
                                    salesforce!==""?(", " + SqlString.escape(salesforce)):", false" 
                                    + `)`
                                
                                db.query(insertQuery, (err2,data2) => {
                                    if (err2){
                                        res.json({
                                            success: false,
                                            msg: "An error occurred while inserting list of resources assigned for the selected employee - " + err2,
                                        })
                                    } else {
                                        let ActionTracker = new Atrack()
                                        ActionTracker.trackAction(
                                          "Inserted list of assigned resources for the selected employee from HR inteface.",
                                          insertQuery,
                                          "organization.employee_assigned_resources",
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
            })
        })
    }

    updateEmployeeAssignedResources(app,db){
        app.post("/updateEmployeeAssignedResources", (req,res) => {
            db.query(
                "SELECT *, (SELECT json_agg(p) FROM (SELECT web_permission_id as id, permission_name as name FROM web_backend.user_permissions JOIN web_backend.web_permissions ON web_permission_id = permission_id WHERE web_user_id = id) p) as permissions FROM web_backend.web_users WHERE id = '" +
                  req.session.userID +
                  "' LIMIT 1",
                (err, data) => {
                  if (data && data.rowCount === 1) {
                    if (data.rows[0].permissions.some((p) => p.name === "admin") ||
                        data.rows[0].permissions.some((p) => p.name === "HR"))
                        {
                        let assignedResourcesCellSerialNum = req.body.assignedResourcesCellSerialNum
                        let assignedResourcesCellModel = req.body.assignedResourcesCellModel
                        let assignedResourcesVoipSerialNum = req.body.assignedResourcesVoipSerialNum
                        let assignedResourcesVoipModel = req.body.assignedResourcesVoipModel
                        let assignedResourcesCompSerialNum = req.body.assignedResourcesCompSerialNum
                        let assignedResourcesCompModel = req.body.assignedResourcesCompModel
                        let assignedResourcesMonitorNum = req.body.assignedResourcesMonitorNum
                        let assignedResourcesLockerNum = req.body.assignedResourcesLockerNum
                        let assignedResourcesLockerComb = req.body.assignedResourcesLockerComb
                        let assignedResourcesBadgeNum = req.body.assignedResourcesBadgeNum
                        let assignedResourcesBenchLoc = req.body.assignedResourcesBenchLoc
                        let assignedResourcesCubicleLoc = req.body.assignedResourcesCubicleLoc
                        let assignedResourcesComputerAssignedDate = req.body.assignedResourcesComputerAssignedDate
                        let assignedResourcesCellPhoneAssignedDate = req.body.assignedResourcesCellPhoneAssignedDate
                        let assignedResourcesDockingStationSerial = req.body.assignedResourcesDockingStationSerial
                        let assignedResourcesLucidChart = req.body.assignedResourcesLucidChart
                        let assignedResourcesAdobeSign = req.body.assignedResourcesAdobeSign
                        let assignedResourcesAdobeCreativeCloud = req.body.assignedResourcesAdobeCreativeCloud
                        let assignedResourcesWebexTeams = req.body.assignedResourcesWebexTeams
                        let assignedResourcesWebexMeetings = req.body.assignedResourcesWebexMeetings
                        let assignedResourcesApAccess = req.body.assignedResourcesApAccess
                        let assignedResourcesMicrosoftO365BusinessPremium = req.body.assignedResourcesMicrosoftO365BusinessPremium
                        let assignedResourcesVoipUSBHeadset = req.body.assignedResourcesVoipUSBHeadset
                        let assignedResourcesVoipBluetoothEarpiece = req.body.assignedResourcesVoipBluetoothEarpiece
                        let assignedResourcesNetsuiteAdminLevelAccess = req.body.assignedResourcesNetsuiteAdminLevelAccess
                        let assignedResourcesNetsuiteWarehouseLevelAccess = req.body.assignedResourcesNetsuiteWarehouseLevelAccess
                        let assignedResourcesSalesforce = req.body.assignedResourcesSalesforce           

                        let assignedResourcesOriginalCellSerialNum = req.body.assignedResourcesOriginalCellSerialNum
                        let assignedResourcesOriginalCellModel = req.body.assignedResourcesOriginalCellModel
                        let assignedResourcesOriginalVoipSerialNum = req.body.assignedResourcesOriginalVoipSerialNum
                        let assignedResourcesOriginalVoipModel = req.body.assignedResourcesOriginalVoipModel
                        let assignedResourcesOriginalCompSerialNum = req.body.assignedResourcesOriginalCompSerialNum
                        let assignedResourcesOriginalCompModel = req.body.assignedResourcesOriginalCompModel
                        let assignedResourcesOriginalMonitorNum = req.body.assignedResourcesOriginalMonitorNum
                        let assignedResourcesOriginalLockerNum = req.body.assignedResourcesOriginalLockerNum
                        let assignedResourcesOriginalLockerComb = req.body.assignedResourcesOriginalLockerComb
                        let assignedResourcesOriginalBadgeNum = req.body.assignedResourcesOriginalBadgeNum
                        let assignedResourcesOriginalBenchLoc = req.body.assignedResourcesOriginalBenchLoc
                        let assignedResourcesOriginalCubicleLoc = req.body.assignedResourcesOriginalCubicleLoc
                        let assignedResourcesOriginalComputerAssignedDate = req.body.assignedResourcesOriginalComputerAssignedDate
                        let assignedResourcesOriginalCellPhoneAssignedDate = req.body.assignedResourcesOriginalCellPhoneAssignedDate
                        let assignedResourcesOriginalDockingStationSerial = req.body.assignedResourcesOriginalDockingStationSerial
                        let assignedResourcesOriginalLucidChart = req.body.assignedResourcesOriginalLucidChart
                        let assignedResourcesOriginalAdobeSign = req.body.assignedResourcesOriginalAdobeSign
                        let assignedResourcesOriginalAdobeCreativeCloud = req.body.assignedResourcesOriginalAdobeCreativeCloud
                        let assignedResourcesOriginalWebexTeams = req.body.assignedResourcesOriginalWebexTeams
                        let assignedResourcesOriginalWebexMeetings = req.body.assignedResourcesOriginalWebexMeetings
                        let assignedResourcesOriginalApAccess = req.body.assignedResourcesOriginalApAccess
                        let assignedResourcesOriginalMicrosoftO365BusinessPremium = req.body.assignedResourcesOriginalMicrosoftO365BusinessPremium
                        let assignedResourcesOriginalVoipUSBHeadset = req.body.assignedResourcesOriginalVoipUSBHeadset
                        let assignedResourcesOriginalVoipBluetoothEarpiece = req.body.assignedResourcesOriginalVoipBluetoothEarpiece
                        let assignedResourcesOriginalNetsuiteAdminLevelAccess = req.body.assignedResourcesOriginalNetsuiteAdminLevelAccess
                        let assignedResourcesOriginalNetsuiteWarehouseLevelAccess = req.body.assignedResourcesOriginalNetsuiteWarehouseLevelAccess
                        let assignedResourcesOriginalSalesforce = req.body.assignedResourcesOriginalSalesforce           
                        let employeeID = req.body.employeeID


                        if (employeeID!=="")
                        {

                            let countQuery = `SELECT COUNT(*) AS total FROM organization.employee_assigned_resources WHERE employee_id = ` + SqlString.escape(employeeID)

                            db.query(countQuery, (err1,data1) => {
                                if (err1){
                                    res.json({
                                        success: false,
                                        msg: "An error occurred while searching for the assigned resources for the selectd employee - " + err1,
                                    })
                                } else if (data1.rowCount === 0){
                                    let insertQuery = `INSERT INTO organization.employee_assigned_resources VALUES (`+SqlString.escape(employeeID)+`, `+
                                    SqlString.escape(assignedResourcesCellSerialNum)+`, 
                                    (SELECT resource_type_id FROM organization.material_resource_types WHERE resource_display_description = `+ SqlString.escape(assignedResourcesCellModel) +` ), `+
                                    SqlString.escape(assignedResourcesVoipSerialNum)+`, 
                                    (SELECT resource_type_id FROM organization.material_resource_types WHERE resource_display_description = `+SqlString.escape(assignedResourcesVoipModel)+` ), `+
                                    SqlString.escape(assignedResourcesCompSerialNum)+`, 
                                    (SELECT resource_type_id FROM organization.material_resource_types WHERE resource_display_description = `+SqlString.escape(assignedResourcesCompModel)+`) `+
                                    assignedResourcesMonitorNum!==""?(", " + SqlString.escape(assignedResourcesMonitorNum)):", 0" +
                                    assignedResourcesLockerNum!==""?(", " + SqlString.escape(assignedResourcesLockerNum)):", 'N/A'" +
                                    assignedResourcesLockerComb!==""?(", " + SqlString.escape(assignedResourcesLockerComb)):", 'N/A'" +
                                    assignedResourcesBadgeNum!==""?(", " + SqlString.escape(assignedResourcesBadgeNum)):", 'N/A'" +
                                    assignedResourcesBenchLoc!==""?(", " + SqlString.escape(assignedResourcesBenchLoc)):", 'N/A'" +
                                    assignedResourcesCubicleLoc!==""?(", " + SqlString.escape(assignedResourcesCubicleLoc)):", 'N/A'" +
                                    assignedResourcesComputerAssignedDate!==""?(", " + SqlString.escape(assignedResourcesComputerAssignedDate)):", '1900-01-01'" +
                                    assignedResourcesCellPhoneAssignedDate!==""?(", " + SqlString.escape(assignedResourcesCellPhoneAssignedDate)):", '1900-01-01'" +
                                    assignedResourcesDockingStationSerial!==""?(", " + SqlString.escape(assignedResourcesDockingStationSerial)):", '0'" +
                                    assignedResourcesLucidChart!==""?(", " + SqlString.escape(assignedResourcesLucidChart)):", false" +
                                    assignedResourcesAdobeSign!==""?(", " + SqlString.escape(assignedResourcesAdobeSign)):", false" +
                                    assignedResourcesAdobeCreativeCloud!==""?(", " + SqlString.escape(assignedResourcesAdobeCreativeCloud)):", false" +
                                    assignedResourcesWebexTeams!==""?(", " + SqlString.escape(assignedResourcesWebexTeams)):", false" +
                                    assignedResourcesWebexMeetings!==""?(", " + SqlString.escape(assignedResourcesWebexMeetings)):", false" +
                                    assignedResourcesApAccess!==""?(", " + SqlString.escape(assignedResourcesApAccess)):", false" +
                                    assignedResourcesMicrosoftO365BusinessPremium!==""?(", " + SqlString.escape(assignedResourcesMicrosoftO365BusinessPremium)):", false" +
                                    assignedResourcesVoipUSBHeadset!==""?(", " + SqlString.escape(assignedResourcesVoipUSBHeadset)):", false" +
                                    assignedResourcesVoipBluetoothEarpiece!==""?(", " + SqlString.escape(assignedResourcesVoipBluetoothEarpiece)):", false" +
                                    assignedResourcesNetsuiteAdminLevelAccess!==""?(", " + SqlString.escape(assignedResourcesNetsuiteAdminLevelAccess)):", false" +
                                    assignedResourcesNetsuiteWarehouseLevelAccess!==""?(", " + SqlString.escape(assignedResourcesNetsuiteWarehouseLevelAccess)):", false" +
                                    assignedResourcesSalesforce!==""?(", " + SqlString.escape(assignedResourcesSalesforce)):", false" 
                                    + `)`

                                    db.query(insertQuery, (err2,data2) => {
                                        if (err2){
                                            res.json({
                                                success: false,
                                                msg: "An error occurred while inserting the selected employee's assigned resources - " + err2,
                                            })
                                        } else {
                                            let ActionTracker = new Atrack()
                                            ActionTracker.trackAction(
                                              "Inserted assigned resources for selected employee from HR inteface.",
                                              insertQuery,
                                              "organization.employee_assigned_resources",
                                              req.session.employeeID,
                                              req.session.permissions
                                            );

                                            if ((assignedResourcesOriginalCellSerialNum !== assignedResourcesCellSerialNum) ||
                                                (assignedResourcesOriginalCellModel !== assignedResourcesCellModel) ||
                                                (assignedResourcesOriginalVoipSerialNum !== assignedResourcesVoipSerialNum) ||
                                                (assignedResourcesOriginalVoipModel !== assignedResourcesVoipModel) ||
                                                (assignedResourcesOriginalCompSerialNum !== assignedResourcesCompSerialNum) ||
                                                (assignedResourcesOriginalCompModel !== assignedResourcesCompModel) ||
                                                (assignedResourcesOriginalMonitorNum !== assignedResourcesMonitorNum) ||
                                                (assignedResourcesOriginalLockerNum !== assignedResourcesLockerNum) ||
                                                (assignedResourcesOriginalLockerComb !== assignedResourcesLockerComb) ||
                                                (assignedResourcesOriginalBadgeNum !== assignedResourcesBadgeNum) ||
                                                (assignedResourcesOriginalBenchLoc !== assignedResourcesBenchLoc) ||
                                                (assignedResourcesOriginalCubicleLoc !== assignedResourcesCubicleLoc) ||
                                                (assignedResourcesOriginalComputerAssignedDate !== assignedResourcesComputerAssignedDate) ||
                                                (assignedResourcesOriginalCellPhoneAssignedDate !== assignedResourcesCellPhoneAssignedDate) ||
                                                (assignedResourcesOriginalDockingStationSerial !== assignedResourcesDockingStationSerial) ||
                                                (assignedResourcesOriginalLucidChart !== assignedResourcesLucidChart) ||
                                                (assignedResourcesOriginalAdobeSign !== assignedResourcesAdobeSign) ||
                                                (assignedResourcesOriginalAdobeCreativeCloud !== assignedResourcesAdobeCreativeCloud) ||
                                                (assignedResourcesOriginalWebexTeams !== assignedResourcesWebexTeams) ||
                                                (assignedResourcesOriginalWebexMeetings !== assignedResourcesWebexMeetings) ||
                                                (assignedResourcesOriginalApAccess !== assignedResourcesApAccess) ||
                                                (assignedResourcesOriginalMicrosoftO365BusinessPremium !== assignedResourcesMicrosoftO365BusinessPremium) ||
                                                (assignedResourcesOriginalVoipUSBHeadset !== assignedResourcesVoipUSBHeadset) ||
                                                (assignedResourcesOriginalVoipBluetoothEarpiece !== assignedResourcesVoipBluetoothEarpiece) ||
                                                (assignedResourcesOriginalNetsuiteAdminLevelAccess !== assignedResourcesNetsuiteAdminLevelAccess) ||
                                                (assignedResourcesOriginalNetsuiteWarehouseLevelAccess !== assignedResourcesNetsuiteWarehouseLevelAccess) ||
                                                (assignedResourcesOriginalSalesforce !== assignedResourcesSalesforce) 
                                            ){
                                                this.sendEmailToSubjectGroup(db,
                                                  "HR Activity Notification",
                                                  `Updated Existing Employee Assigned Resources.  You are receiving this email because the following assigned resources have been updated for ${firstName} ${lastName}: \n\n` +
                                                  assignedResourcesOriginalCellSerialNum !== assignedResourcesCellSerialNum?
                                                  `Last Cell Phone Serial Number: ${assignedResourcesOriginalCellSerialNum}\nNew Cell Phone Serial Number: ${assignedResourcesCellSerialNum}\n\n`:"" +
                                                  assignedResourcesOriginalCellModel !== assignedResourcesCellModel?
                                                  `Last Cell Phone Model: ${assignedResourcesOriginalCellModel}\nNew Cell Phone Model: ${assignedResourcesCellModel}\n\n`:"" +
                                                  assignedResourcesOriginalVoipSerialNum !== assignedResourcesVoipSerialNum?
                                                  `Last VOIP Phone Serial Number: ${assignedResourcesOriginalVoipSerialNum}\nNew VOIP Phone Serial Number: ${assignedResourcesVoipSerialNum}\n\n`:"" +
                                                  assignedResourcesOriginalVoipModel !== assignedResourcesVoipModel?
                                                  `Last VOIP Phone Model: ${assignedResourcesOriginalVoipModel}\nNew VOIP Phone Model: ${assignedResourcesVoipModel}\n\n`:"" +
                                                  assignedResourcesOriginalCompSerialNum !== assignedResourcesCompSerialNum?
                                                  `Last Computer Phone Serial Number: ${assignedResourcesOriginalCompSerialNum}\nNew Computer Phone Serial Number: ${assignedResourcesCompSerialNum}\n\n`:"" +
                                                  assignedResourcesOriginalCompModel !== assignedResourcesCompModel?
                                                  `Last Computer Model: ${assignedResourcesOriginalCompModel}\nNew Computer Model: ${assignedResourcesCompModel}\n\n`:"" +
                                                  assignedResourcesOriginalMonitorNum !== assignedResourcesMonitorNum?
                                                  `Last Number of Monitors: ${assignedResourcesOriginalMonitorNum}\nNew Number of Monitors: ${assignedResourcesMonitorNum}\n\n`:"" +
                                                  assignedResourcesOriginalLockerNum !== assignedResourcesLockerNum?
                                                  `Last Locker Number: ${assignedResourcesOriginalLockerNum}\nNew Locker Number: ${assignedResourcesLockerNum}\n\n`:"" +
                                                  assignedResourcesOriginalLockerComb !== assignedResourcesLockerComb?
                                                  `Last Locker Combination: ${assignedResourcesOriginalLockerComb}\nNew Locker Combination: ${assignedResourcesLockerComb}\n\n`:"" +
                                                  assignedResourcesOriginalBadgeNum !== assignedResourcesBadgeNum?
                                                  `Last Badge Number: ${assignedResourcesOriginalBadgeNum}\nNew Badge Number: ${assignedResourcesBadgeNum}\n\n`:"" +
                                                  assignedResourcesOriginalBenchLoc !== assignedResourcesBenchLoc?
                                                  `Last Bench Location: ${assignedResourcesOriginalBenchLoc}\nNew Bench Location: ${assignedResourcesBenchLoc}\n\n`:"" +
                                                  assignedResourcesOriginalCubicleLoc !== assignedResourcesCubicleLoc?
                                                  `Last Cubicle Location: ${assignedResourcesOriginalCubicleLoc}\nNew Cubicle Location: ${assignedResourcesCubicleLoc}\n\n`:"" +
                                                  assignedResourcesOriginalComputerAssignedDate !== assignedResourcesComputerAssignedDate?
                                                  `Last Computer Assigned Date: ${assignedResourcesOriginalComputerAssignedDate}\nNew Computer Assigned Date: ${assignedResourcesComputerAssignedDate}\n\n`:"" +
                                                  assignedResourcesOriginalCellPhoneAssignedDate !== assignedResourcesCellPhoneAssignedDate?
                                                  `Last Cell Phone Assigned Date: ${assignedResourcesOriginalCellPhoneAssignedDate}\nNew Cell Phone Assigned Date: ${assignedResourcesCellPhoneAssignedDate}\n\n`:"" +
                                                  assignedResourcesOriginalDockingStationSerial !== assignedResourcesDockingStationSerial?
                                                  `Last Docking Station Serial: ${assignedResourcesOriginalDockingStationSerial}\nNew Docking Station Serial: ${assignedResourcesDockingStationSerial}\n\n`:"" +
                                                  assignedResourcesOriginalLucidChart !== assignedResourcesLucidChart?
                                                  `Last Lucid Chart Assigned: ${assignedResourcesOriginalLucidChart}\nNew Lucid Chart Assigned: ${assignedResourcesLucidChart}\n\n`:"" +
                                                  assignedResourcesOriginalAdobeSign !== assignedResourcesAdobeSign?
                                                  `Last Adobe Sign Assigned: ${assignedResourcesOriginalAdobeSign}\nNew Adobe Sign Assigned: ${assignedResourcesAdobeSign}\n\n`:"" +
                                                  assignedResourcesOriginalAdobeCreativeCloud !== assignedResourcesAdobeCreativeCloud?
                                                  `Last Adoble Creative Cloud Assigned: ${assignedResourcesOriginalAdobeCreativeCloud}\nNew Adobe Creative Cloud Assigned: ${assignedResourcesAdobeCreativeCloud}\n\n`:"" +
                                                  assignedResourcesOriginalWebexTeams !== assignedResourcesWebexTeams?
                                                  `Last Webex Teams Assigned: ${assignedResourcesOriginalWebexTeams}\nNew Webex Teams Assigned: ${assignedResourcesWebexTeams}\n\n`:"" +
                                                  assignedResourcesOriginalWebexMeetings !== assignedResourcesWebexMeetings?
                                                  `Last Webex Meetings Assigned: ${assignedResourcesOriginalWebexMeetings}\nNew Webex Meetings Assigned: ${assignedResourcesWebexMeetings}\n\n`:"" +
                                                  assignedResourcesOriginalApAccess !== assignedResourcesApAccess?
                                                  `Last AP Access Assigned: ${assignedResourcesOriginalApAccess}\nNew AP Access Assigned: ${assignedResourcesApAccess}\n\n`:"" +
                                                  assignedResourcesOriginalMicrosoftO365BusinessPremium !== assignedResourcesMicrosoftO365BusinessPremium?
                                                  `Last O365 Business Premium Assigned: ${assignedResourcesOriginalMicrosoftO365BusinessPremium}\nNew O365 Business Premium Assigned: ${assignedResourcesMicrosoftO365BusinessPremium}\n\n`:"" +
                                                  assignedResourcesOriginalVoipUSBHeadset !== assignedResourcesVoipUSBHeadset?
                                                  `Last VoIP USB Headset Assigned: ${assignedResourcesOriginalVoipUSBHeadset}\nNew VoIP USB Headset Assigned: ${assignedResourcesVoipUSBHeadset}\n\n`:"" +
                                                  assignedResourcesOriginalVoipBluetoothEarpiece !== assignedResourcesVoipBluetoothEarpiece?
                                                  `Last VoIP Bluetooth Earbud Assigned: ${assignedResourcesOriginalVoipBluetoothEarpiece}\nNew VoIP Bluetooth Earbud Assigned: ${assignedResourcesVoipBluetoothEarpiece}\n\n`:"" +
                                                  assignedResourcesOriginalNetsuiteAdminLevelAccess !== assignedResourcesNetsuiteAdminLevelAccess?
                                                  `Last NetSuite Admin License Assigned: ${assignedResourcesOriginalNetsuiteAdminLevelAccess}\nNew NetSuite Admin License Assigned: ${assignedResourcesNetsuiteAdminLevelAccess}\n\n`:"" +
                                                  assignedResourcesOriginalNetsuiteWarehouseLevelAccess !== assignedResourcesNetsuiteWarehouseLevelAccess?
                                                  `Last NetSuite Warehouse License Assigned: ${assignedResourcesOriginalNetsuiteWarehouseLevelAccess}\nNew NetSuite Warehouse License Assigned: ${assignedResourcesNetsuiteWarehouseLevelAccess}\n\n`:"" +
                                                  assignedResourcesOriginalSalesforce !== assignedResourcesSalesforce?
                                                  `Last Salseforce Assigned: ${assignedResourcesOriginalSalesforce}\nNew Salesforce Assigned: ${assignedResourcesSalesforce}\n\n`:""                             
                                                );
                                            }

                                            res.json({
                                                success: true,
                                            })
                                        }
                                    })
                                } else if (data1.rowCount === 1){
                                    `UPDATE organization.employee_assigned_resources SET 
                                       webex_teams=` + assignedResourcesWebexTeams!==""? SqlString.escape(assignedResourcesWebexTeams):"false" +
                                    `, webex_meetings=` + assignedResourcesWebexMeetings!==""? SqlString.escape(assignedResourcesWebexMeetings):"false" +
                                    `, ap_access=` + assignedResourcesApAccess!==""? SqlString.escape(assignedResourcesApAccess):"false" +
                                    `, netsuite_full_license=` + assignedResourcesNetsuiteAdminLevelAccess!==""? SqlString.escape(assignedResourcesNetsuiteAdminLevelAccess):"false" +
                                    `, netsuite_warehouse_license=` + assignedResourcesNetsuiteWarehouseLevelAccess!==""? SqlString.escape(assignedResourcesNetsuiteWarehouseLevelAccess):"false" +
                                    `, locker_number=` + assignedResourcesLockerNum!==""? SqlString.escape(assignedResourcesLockerNum):"false" +
                                    `, assigned_locker_combination=` + assignedResourcesLockerComb!==""? SqlString.escape(assignedResourcesLockerComb):"false" +
                                    `, voip_usb_headset=` + assignedResourcesVoipUSBHeadset!==""? SqlString.escape(assignedResourcesVoipUSBHeadset):"false" +
                                    `, voip_bluetooth_earpiece=` + assignedResourcesVoipBluetoothEarpiece!==""? SqlString.escape(assignedResourcesVoipBluetoothEarpiece):"false" +
                                    `, voip_phone_serial_number=` + assignedResourcesVoipSerialNum!==""? SqlString.escape(assignedResourcesVoipSerialNum):"'N/A'" +
                                    `, voip_phone_model_id = (SELECT resource_type_id FROM organization.material_resource_types WHERE resource_display_description = `+SqlString.escape(assignedResourcesVoipModel)+` )
                                     , cell_phone_serial_number=` + assignedResourcesCellSerialNum!==""? SqlString.escape(assignedResourcesCellSerialNum):"'N/A'" +
                                    `, cell_phone_model_id = (SELECT resource_type_id FROM organization.material_resource_types WHERE resource_display_description = `+ SqlString.escape(assignedResourcesCellModel) +` )
                                     , cell_phone_assigned_date=` + assignedResourcesCellPhoneAssignedDate!==""? SqlString.escape(assignedResourcesCellPhoneAssignedDate):"'1900-01-01'" +
                                    `, docking_station_serial=` + assignedResourcesDockingStationSerial!==""? SqlString.escape(assignedResourcesDockingStationSerial):"'0'" +
                                    `, number_of_monitors=` + assignedResourcesMonitorNum!==""? SqlString.escape(assignedResourcesMonitorNum):"'0'" +
                                    `, computer_serial_number=` + assignedResourcesCompSerialNum!==""? SqlString.escape(assignedResourcesCompSerialNum):"'N/A'" +
                                    `, computer_model_id = (SELECT resource_type_id FROM organization.material_resource_types WHERE resource_display_description = `+SqlString.escape(assignedResourcesCompModel)+`)
                                     , computer_assigned_date=` + assignedResourcesComputerAssignedDate!==""? SqlString.escape(assignedResourcesComputerAssignedDate):"'1900-01-01'" +
                                     `, badge_number=` + assignedResourcesBadgeNum!==""? SqlString.escape(assignedResourcesBadgeNum):"'Unknown'" +
                                     `, bench_location=` + assignedResourcesBenchLoc!==""? SqlString.escape(assignedResourcesBenchLoc):"'N/A'" +
                                     `, cubicle_location=` + assignedResourcesCubicleLoc!==""? SqlString.escape(assignedResourcesCubicleLoc):"'N/A'" +
                                     `, lucidchart=` + assignedResourcesLucidChart!==""? SqlString.escape(assignedResourcesLucidChart):"false" +
                                     `, adobe_creative_cloud=` + assignedResourcesAdobeCreativeCloud!==""? SqlString.escape(assignedResourcesAdobeCreativeCloud):"false" +
                                     `, adobe_sign=` + assignedResourcesAdobeSign!==""? SqlString.escape(assignedResourcesAdobeSign):"false" +
                                     `, o365_business_premium=` + assignedResourcesMicrosoftO365BusinessPremium!==""? SqlString.escape(assignedResourcesMicrosoftO365BusinessPremium):"false" +
                                     `, salesforce=` + assignedResourcesSalesforce!==""? SqlString.escape(assignedResourcesSalesforce):"false" +
                                     ` WHERE employee_id=` + SqlString.escape(employeeID)

                                    db.query(updateQuery, (err2,data2) => {
                                        if (err2){
                                            res.json({
                                                success: false,
                                                msg: "An error occurred while updating the selected employee's assigned resources - " + err2,
                                            })
                                        } else {
                                            let ActionTracker = new Atrack()
                                            ActionTracker.trackAction(
                                              "Updated assigned resources for selected employee from HR inteface.",
                                              updateQuery,
                                              "organization.employee_assigned_resources",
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
                                msg: "Employee Id is invalid.",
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
                      msg: "You do not have permission to do this.",
                    });
                }
            })
        })
    }

    updateEmployeeDetails(app,db){
        app.post("/updateEmployeeDetails", (req,res) => {
            db.query(
                "SELECT *, (SELECT json_agg(p) FROM (SELECT web_permission_id as id, permission_name as name FROM web_backend.user_permissions JOIN web_backend.web_permissions ON web_permission_id = permission_id WHERE web_user_id = id) p) as permissions FROM web_backend.web_users WHERE id = '" +
                  req.session.userID +
                  "' LIMIT 1",
                (err, data) => {
                  if (data && data.rowCount === 1) {
                    if (data.rows[0].permissions.some((p) => p.name === "admin") ||
                        data.rows[0].permissions.some((p) => p.name === "HR")) 
                        {
                        let employeeID = req.body.employeeID
                        let addressID = req.body.addressID
                        let firstName = req.body.firstName
                        let lastName = req.body.lastName
                        let statusName = req.body.statusName
                        let originalStatusName = req.body.originalStatusName
                        let departmentName = req.body.departmentName
                        let supervisortName = req.body.supervisorName
                        let positionName = req.body.positionName
                        let locationName = req.body.locationName
                        let workEmail = req.body.workEmail
                        let workPhone = req.body.workPhone
                        let personalEmail = req.body.personalEmail
                        let personalPhone = req.body.personalPhone
                        let suite = req.body.suite
                        let street1 = req.body.street1
                        let street2 = req.body.street2
                        let city = req.body.city
                        let stateProvince = req.body.stateProvince
                        let country = req.body.country
                        let postalCode = req.body.postalCode
    
                        let updateQuery = `UPDATE organization.employees SET first_name = ` + SqlString.escape(firstName) + `, last_name = ` + SqlString.escape(lastName) + `, work_email = ` + SqlString.escape(workEmail) + 
                        `, phone = ` + SqlString.escape(workPhone) + `, personal_email = ` + SqlString.escape(personalEmail) + `, personal_phone = ` + SqlString.escape(personalPhone) + `, 
                        employee_status_id = (SELECT employee_status_id FROM organization.employee_statuses WHERE employee_status_name = `+SqlString.escape(statusName)+`), 
                        department_id = (SELECT department_id FROM organization.departments WHERE department_name = `+SqlString.escape(departmentName)+`), 
                        supervisor_id = (SELECT employee_id FROM organization.employees WHERE first_name = `+SqlString.escape(supervisortName.split(" ")[0])+` AND last_name = `+SqlString.escape(supervisortName.split(" ")[1])+`), 
                        location_id = (SELECT location_id FROM organization.locations WHERE location_name = `+SqlString.escape(locationName)+`), 
                        position_id = (SELECT position_id FROM organization.position_name WHERE position_name = `+SqlString.escape(positionName)+`) WHERE employee_id = ` + SqlString.escape(employeeID)
    
                        db.query(updateQuery, (err1, data1) => {
                            if (err1){
                                res.json({
                                    success: false,
                                    msg: "An error occurred while updating the selected employee details - " + err1,
                                })
                            } else {

                                if (street1 !== "" && city !== "" && stateProvince !== "" && country !== "" && postal_code !== ""){

                                    let countQuery = `SELECT COUNT (*) AS total FROM organization.addresses WHERE address_id = ` + SqlString.escape(addressID) + ` AND address_type_id = 3`
    
                                    db.query(countQuery, (err2,data2) => {
                                        if (data2.rowCount === 1) {
                                            let updateAddressQuery = `UPDATE organization.addresses SET suite = ` + SqlString.escape(suite) + `, street_1 = `+SqlString.escape(street1)+`, street_2 = `+SqlString.escape(street2)+`, 
                                            city = `+SqlString.escape(city)+`, state_province = `+SqlString.escape(stateProvince)+`, country = `+SqlString.escape(country)+`, postal_code = `+SqlString.escape(postalCode)+` 
                                            WHERE address_id = ` + SqlString.escape(addressID)
                
                                            db.query(updateAddressQuery, (err3, data3) => {
                                                if (err3){
                                                    res.json({
                                                        success: false,
                                                        msg: "An error occurred while updating the selected employee address details - " + err3,
                                                    })
                                                } else {
                                                    let ActionTracker = new Atrack()
                                                    
                                                    ActionTracker.trackAction(
                                                      "Updated selected employee details from HR interface.",
                                                      updateQuery,
                                                      "organization.employees",
                                                      req.session.employeeID,
                                                      req.session.permissions
                                                    );
        
                                                    ActionTracker.trackAction(
                                                      "Updated selected employee home address from HR interface.",
                                                      updateAddressQuery,
                                                      "organization.addresses",
                                                      req.session.employeeID,
                                                      req.session.permissions
                                                    );

                                                    if (statusName === "Inactive" && originalStatusName !== "Inactive"){
                                                        this.sendEmailToSubjectGroup(db,
                                                          "HR Activity Notification",
                                                          "Contract Inactive / Sabbatical Update.  You are receiving this email because the status of the following employee has been updated to 'Inactive': \n\n" +
                                                          `${firstName} ${lastName}\n\n` +
                                                          `Please temporarily disable the employee's email, Active Directory, and Webex accounts.\n\n`
                                                        );
                                                    }
        
                                                    res.json({
                                                        success: true,
                                                    })
                                                }
                                            })
                                        } else if (data2.rowCount === 0){
                                            let insertAddressQuery = `INSERT INTO organization.addresses (`+(suite===""?``:` suite,`)+` street_1,`+(street2===""?``:` street_2,`)+` city, state_province, country, 
                                            postal_code, entity_id, address_type_id, address_status_id) VALUES (`+(suite===""?``:(SqlString.escape(suite) + `, `))+SqlString.escape(street1)+`, 
                                            `+(street2===""?``:(SqlString.escape(street2) + `, `)) + SqlString.escape(city)+`, `+SqlString.escape(stateProvince)+`, `+SqlString.escape(country)+`, `+SqlString.escape(postalCode)+`, 
                                            `+SqlString.escape(employeeID)+`, 3, 1)`
    
                                            db.query(insertAddressQuery, (err3,data3) => {
                                                if (err3){
                                                    res.json({
                                                        success: false,
                                                        msg: "An error occurred while updating the selected employee address details - " + err3,
                                                    })
                                                } else {
                                                    let ActionTracker = new Atrack()
                                                    
                                                    ActionTracker.trackAction(
                                                      "Updated selected employee details from HR interface.",
                                                      updateQuery,
                                                      "organization.employees",
                                                      req.session.employeeID,
                                                      req.session.permissions
                                                    );
        
                                                    ActionTracker.trackAction(
                                                      "Inserted selected employee home address from HR interface.",
                                                      insertAddressQuery,
                                                      "organization.addresses",
                                                      req.session.employeeID,
                                                      req.session.permissions
                                                    );

                                                    if (statusName === "Inactive" && originalStatusName !== "Inactive"){
                                                        this.sendEmailToSubjectGroup(db,
                                                          "HR Activity Notification", 
                                                          "Contract Inactive / Sabbatical Update. You are receiving this email because the status of the following employee has been updated to 'Inactive': \n\n" +
                                                          `${firstName} ${lastName}\n\n` +
                                                          `Please temporarily disable the employee's email and Webex accounts.\n\n`
                                                        );
                                                    }
        
                                                    res.json({
                                                        success: true,
                                                    })
                                                }
                                            })
                                        }
                                    })

                                } else {
                                    let ActionTracker = new Atrack()
                                    ActionTracker.trackAction(
                                      "Updated selected employee details from HR interface.",
                                      updateQuery,
                                      "organization.employees",
                                      req.session.employeeID,
                                      req.session.permissions
                                    );
                        
                                    res.json({
                                        success: true,
                                    })
                                }
                            }
                        })
                    } else {
                        res.json({
                          success: false,
                          msg: "You do not have permission to do this.",
                        });
                    }
                }
            })

        })
    }

    getEmployees(app,db){
        app.post("/getEmployees", (req,res) => {
            let pageIndex = 0;
            if (!isNaN(req.body.pageIndex)) {
              pageIndex = req.body.pageIndex;
            }
            let pageSize = 20;
            if (!isNaN(req.body.pageSize)) {
                pageSize = req.body.pageSize;
            }
            let departmentFilter = "";
            if (req.body.departmentFilter) {
              departmentFilter = req.body.departmentFilter;
            }
            let supervisorFilter = req.body.supervisorFilter;
            let firstName = "";
            let lastName = "";
            if (supervisorFilter)
            {
                if (supervisorFilter.split(" ").length > 1) {
                    firstName = supervisorFilter.split(" ")[0];
                    lastName = supervisorFilter.split(" ")[1];
                }
            }
            let locationFilter = "";
            if (req.body.locationFilter) {
              departmentFilter = req.body.locationFilter;
            }

            let selectQuery = `SELECT json_agg(emps) AS employees, (SELECT COUNT(*) FROM organization.employees em WHERE employee_status_id IN (7,8,9,10,11,12,13,14,16,17)
            AND location_id IN (SELECT location_id FROM organization.locations WHERE location_name ILIKE '%`+locationFilter+`%') 
            AND department_id IN (SELECT department_id FROM organization.departments WHERE department_name ILIKE '%`+departmentFilter+`%') 
            AND (supervisor_id IN (SELECT employee_id FROM organization.employees WHERE first_name ILIKE '%`+firstName+`%' AND last_name ILIKE '%`+lastName+`%') OR supervisor_id = 0) ) AS total 
            FROM (SELECT employee_id AS id, CONCAT (first_name, ' ', last_name) AS "fullName", first_name AS "firstName", last_name AS "lastName", work_email AS "workEmail", 
            phone AS "workPhone", personal_email AS "personalEmail", personal_phone AS "personalPhone", start_date AS "startDate", 
            (SELECT row_to_json(dept) AS department FROM (SELECT department_id AS id, department_name AS name, 
                (SELECT row_to_json(dh) AS head FROM (SELECT employee_id AS id, CONCAT(first_name, ' ', last_name) AS name FROM organization.employees WHERE employee_id=de.department_head) dh), 
                (SELECT json_agg(ds) AS supervisors FROM (SELECT supervisor_id AS id, 
                    (SELECT row_to_json(al) AS "approvalLevel" FROM (SELECT level_id AS id, level_name AS name FROM organization.approval_levels WHERE level_id=super.approval_level) al), 
                    (SELECT CONCAT(first_name, ' ', last_name) AS name FROM organization.employees WHERE employee_id=super.supervisor_id) FROM organization.supervisors super WHERE department_id=em.department_id) ds) 
                FROM organization.departments de WHERE department_id = em.department_id) dept), 
            (SELECT row_to_json(sup) AS supervisor FROM (SELECT employee_id AS id, CONCAT(first_name, ' ', last_name) AS name FROM organization.employees WHERE employee_id = em.supervisor_id) sup), 

            (SELECT row_to_json(pos) AS position FROM (SELECT position_id AS id, position_name AS name, 
            (SELECT row_to_json(tFP) FROM (SELECT * FROM organization.resources_required_by_position WHERE position_id= em.position_id) tFP) AS "trainingForPosition" 
            FROM organization.position_name WHERE position_id = em.position_id) pos), 

            (SELECT row_to_json(loc) AS location FROM (SELECT location_name AS name FROM organization.locations WHERE location_id = em.location_id) loc), 

            (SELECT row_to_json(hA) AS "homeAddress" FROM (SELECT address_id AS id, suite AS suite, street_1 AS "street1", street_2 AS "street2", city AS city, state_province AS "stateProvince", country AS country, postal_code AS postal 
            FROM organization.addresses WHERE address_id = em.home_address_id AND address_type_id = 3) hA), 
            
            (SELECT json_agg(eCs) AS "emergencyContacts" FROM (SELECT CONCAT(emergency_contact_first_name, ' ', emergency_contact_last_name) AS "fullName", emergency_contact_first_name AS "firstName", 
            emergency_contact_last_name AS "lastName", emergency_contact_phone_number AS phone, emergency_contact_email_address AS email, relationship_with_employee AS relation FROM organization.emergency_contacts 
            WHERE employee_id = em.employee_id) eCs), 

            (SELECT json_agg(aPer) AS "adminPermissions" FROM (SELECT web_permission_id as id, permission_name as name FROM web_backend.user_permissions JOIN web_backend.web_permissions ON web_permission_id = permission_id
            JOIN web_backend.web_users ON id = web_backend.user_permissions.web_user_id  WHERE employee_id = em.employee_id) aPer),

            (SELECT json_agg(eRep) AS "employeeReports" FROM (SELECT rrd.report_id as id, rrd.report_name as name FROM reporting.report_details rrd JOIN reporting.report_recipients rrr ON rrr.report_id = rrd.report_id
            WHERE rrr.employee_id = em.employee_id) eRep),
       
            (SELECT row_to_json(aR) AS "assignedResources" FROM (SELECT cell_phone_serial_number AS "cellSerialNum", voip_phone_serial_number AS "voipSerialNum", computer_serial_number AS "compSerialNum", 
            number_of_monitors AS "monitorNum", locker_number AS "lockerNum", assigned_locker_combination AS "lockerComb", badge_number AS "badgeNum", bench_location AS "benchLoc", cubicle_location AS "cubicleLoc", 
            (SELECT row_to_json(cM) AS "cellModel" FROM (SELECT resource_type_id AS id, resource_display_description AS name FROM organization.material_resource_types WHERE resource_type_id = ear.cell_phone_model_id) cM), 
            (SELECT row_to_json(vM) AS "voipModel" FROM (SELECT resource_type_id AS id, resource_display_description AS name FROM organization.material_resource_types WHERE resource_type_id = ear.voip_phone_model_id) vM), 
            (SELECT row_to_json(coM) AS "compModel" FROM (SELECT resource_type_id AS id, resource_display_description AS name FROM organization.material_resource_types WHERE resource_type_id = ear.computer_model_id) coM) 
            FROM organization.employee_assigned_resources ear WHERE employee_id = em.employee_id) aR), 

            (SELECT json_agg(sRs) AS "securityRecords" FROM (SELECT expiry_date::date AS "expiryDate", security_reference AS reference, certificate_oid AS oid, 
            (SELECT row_to_json(SL) AS "securityLevel" FROM (SELECT security_level_id AS id, security_level_display_name AS name FROM organization.employee_security_levels WHERE security_level_id = sr.security_level_id ) sL) 
            FROM organization.employee_security_records sr WHERE employee_id = em.employee_id) sRs), 

            (SELECT json_agg(tRs) AS "trainingRecords" FROM (SELECT last_completed::varchar AS "lastCompleted", grade_received AS grade, certificate_oid AS oid, 
            (SELECT row_to_json(tR) AS record FROM (SELECT training_id AS id, training_display_name AS name, days_until_refresher_required AS "daysLeft", notification_days_before_expiry AS "daysBeforeExpiry", 
            (SELECT row_to_json(pO) AS position FROM (SELECT position_id AS id, position_name AS name FROM organization.position_name WHERE position_id = rT.position_id) pO) 
            FROM organization.required_training rT WHERE training_id = etrs.training_id AND (position_id = em.position_id OR position_id = 58)) 
            tR) FROM organization.employee_training_records etrs WHERE employee_id = em.employee_id) tRs), 

            (SELECT row_to_json(rA) AS "resourcesAssigned" FROM (SELECT * FROM organization.employee_assigned_resources WHERE employee_id = em.employee_id) rA), 

            (SELECT row_to_json(st) AS status FROM (SELECT employee_status_id AS id, employee_status_name AS name FROM organization.employee_statuses WHERE employee_status_id = em.employee_status_id) st), 

            (SELECT row_to_json(rR) AS "resourcesRequired" FROM (SELECT * FROM organization.resources_required_by_position WHERE position_id = em.position_id) rR) 

            FROM organization.employees em WHERE employee_status_id IN (7,8,9,10,11,12,13,14,16,17)
            AND location_id IN (SELECT location_id FROM organization.locations WHERE location_name ILIKE '%`+locationFilter+`%')
            AND department_id IN (SELECT department_id FROM organization.departments WHERE department_name ILIKE '%`+departmentFilter+`%') 
            AND (supervisor_id IN (SELECT employee_id FROM organization.employees WHERE first_name ILIKE '%`+firstName+`%' AND last_name ILIKE '%`+lastName+`%') OR supervisor_id = 0) 
            ORDER BY first_name limit `+pageSize+` offset `+pageSize*pageIndex+`) emps`
            
            console.log(selectQuery)
            
            db.query(selectQuery, (err,data) => {
                if (err){
                    res.json({
                        success: false,
                        msg: "An error occurred while querying the details employees list for HR - " + err,
                    })
                } else {
                    res.json({
                        success: true,
                        employees: data.rows[0].employees,
                        total: data.rows[0].total,                     
                    })
                }
            })
        })
    }

    sendEmailToSubjectGroup(db, subject, message) {

        let recipientsQuery = `SELECT work_email FROM organization.employees emp INNER JOIN reporting.report_recipients rrr ON rrr.employee_id = emp.employee_id 
                              INNER JOIN reporting.report_details rrd ON rrd.report_id = rrr.report_id WHERE rrd.report_name = ` + SqlString.escape(subject)

        db.query(recipientsQuery, (err,data) => {
            if (err){
                 console.log(err);
            } else if (data.rowCount > 0) {
                data.rows.forEach((row) => {
                   console.log(row.work_email);
                   this.sendEmail(row.work_email, subject, message);
                });
            } 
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
            console.log("Email sent to: " + to + " Response: " + msg.response);
          }
      });
    }
}

module.exports = HRRouter;