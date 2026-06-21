const e = require("express");
const SqlString = require("sqlstring");
const Atrack = require("../common/ActionTracker");
const nodemailer = require("nodemailer");
const ActionTracker = new Atrack();
const pgsql = require("pg").Pool;
const sql = require("mssql").ConnectionPool;
const xlsxStyle = require("xlsx-js-style");
const fs = require("fs");

var dbHouse = new pgsql({
  host: process.env.DBIP,
  port: process.env.DBPORT,
  user: process.env.DBUSER,
  password: process.env.DBPASS,
  database: process.env.HISTORYSCHEMA,
});

var advanceDB = new sql({
  user: process.env.AdvanceDBUSER,
  password: process.env.AdvanceDBPASS,
  database: process.env.AdvanceDBNAME,
  port: process.env.AdvanceDBPORT,
  server: process.env.AdvanceDBIP,
});

var advance2DB = new sql({
  user: process.env.Advance2DBUSER,
  password: process.env.Advance2DBPASS,
  database: process.env.Advance2DBNAME,
  port: process.env.Advance2DBPORT,
  server: process.env.Advance2DBIP,
});

class OrderRouter {
  constructor(app, db) {
    dbHouse = new pgsql({
      host: process.env.DBIP,
      port: process.env.DBPORT,
      user: process.env.DBUSER,
      password: process.env.DBPASS,
      database: process.env.HISTORYSCHEMA,
    });
    this.getCustomerOrders(app, db);
    this.getCustomerOrderStatuses(app, db);
    this.getWorkOrders(app,db);
    this.getUnitActionRoutingStages(app,db);
    this.saveCustomerOrder(app,db);
    this.getAllShippingAddresses(app,db);
    this.getAllBillingAddresses(app,db);
    this.saveWorkOrder(app,db);
    this.getBillingAddressesForCustomer(app,db);
    this.getShippingAddressesForCustomer(app,db);
    this.getSalesReps(app,db);
    this.getCustomerForContract(app,db);
    this.createCO_WO_OT(app,db);
    this.createCO_OT(app,db);
    this.getCurrentAPMaxWOID(app,db);
    this.searchExistingPricing(app,db);
    this.addOrderToSnag(app,db);
    this.CheckProductExists(app,db);
    this.CheckProductExistsRDash(app,db);
    this.CheckAssemblyAdvance(app,db);
    this.CheckAssemblyAdvance2(app,db);
    this.existsPO(app,db);
    this.existsPOandSNcombo(app,db);
    this.CheckExistsT005(app,db);
    this.CalculatePrice(app,db);
    this.existsSN(app,db);
    this.existsSNActive(app,db);
    this.existsSNinCONotes(app,db);
    this.getMTIMECienaCount(app,db);
    this.getUnitActionRouteNames(app,db);
    this.getSNHistoricalSKUs(app,db);
    this.checkWarranty(app,db);
    this.checkMaxNoOfRepairs(app,db);
    this.getSLAPrice(app,db);
    this.getBillingAddressFromCSSL(app,db);
    this.createATTPreAlert(app,db);
    this.createATTRMANumber(app,db);
    this.updateAndEmailATTSpreadsheet(app,db);
    this.sendOrderCreationEmail(app,db);
  }

  sendOrderCreationEmail(app,db){
    app.post("/sendOrderCreationEmail", (req,res) => {

      let uploadedOrders = req.body.uploadedOrders

      let emailQuery = `SELECT work_email AS "workEmail" 
      FROM organization.employees emp 
      JOIN reporting.report_recipients rr ON rr.employee_id = emp.employee_id 
      JOIN reporting.report_details rd ON rd.report_id = rr.report_id 
      WHERE rd.report_name = 'Rentrack Order Creation'`

      let emailBody = uploadedOrders.length.toString() + " orders have been uploaded. Here is the reference:\n\n"

      let poList = ``
      let snList = ``

      uploadedOrders.forEach(order => {
        poList += `'` + order["PURCHASE ORDER NO"].toString().toUpperCase().trim() + `', `
        snList += `'` + order["SERIAL NUMBER"].toString().toUpperCase().trim() + `', `
      })

      poList = poList.slice(0,-2)
      snList = snList.slice(0,-2)

      db.query(emailQuery, (err,data) => {
        if (err){
          res.json({
            success: false,
            msg: "An error occurred while querying the email recipients for Order Creation - " + err,
          })
        } else {

          let emails = data.rows.map(row => row.workEmail)

          let woQuery = `SELECT wo.work_order_name AS "wON", wo.serial_number AS "sN", co.purchase_order AS "pO", ot.part_number AS "pN"  
          FROM revenue_generation.work_orders wo 
          JOIN sales.customer_orders co ON co.customer_order_id = wo.customer_order_id 
          JOIN sales.order_tickets ot ON ot.customer_order_id = wo.customer_order_id 
          WHERE co.purchase_order IN (` + poList + `) AND wo.serial_number IN (` + snList + `)`

          db.query(woQuery, (err1,data1) => {
            if (err1){
              res.json({
                success: false,
                msg: "An error occurred while querying the work order #'s of the recently uploaded orders - " + err1,
              })
            } else {

              data1.rows.forEach(order => {
                emailBody = emailBody + order.pO + " " + order.sN + " " + order.pN + " " + order.wON + "\n\n"
              })

              emails.forEach(email => {
                this.sendEmail(
                  email,
                  "Order Upload Ticket",
                  emailBody
                );
              })
              
            }
          })

        }
      })

    })
  }

  updateAndEmailATTSpreadsheet(app,db){
    app.post("/updateAndEmailATTSpreadsheet", (req,res) => {

      let rmaNumber = req.body.rmaNumber
      let date = req.body.date
      let requesterName = req.body.requesterName
      let requesterCSSLName = req.body.requesterCSSLName
      let requesterPhone = req.body.requesterPhone
      let requesterEmail = req.body.requesterEmail
      let returnSAAttn = req.body.returnSAAttn
      let returnSACityStateZIP = req.body.returnSACityStateZIP
      let returnSAStreetAddress = req.body.returnSAStreetAddress
      let PO = req.body.PO
      let POLine = req.body.POLine
      let attEmailInvoiceTo = req.body.attEmailInvoiceTo
      let emailRMARequestTo = req.body.emailRMARequestTo
      let emailRMARequestTo2 = req.body.emailRMARequestTo2
      let shipItemsRepairToName = req.body.shipItemsRepairToName
      let shipItemsRepairToStreet = req.body.shipItemsRepairToStreet
      let shipItemsRepairToState = req.body.shipItemsRepairToState
      let shipItemsRepairToCountry = req.body.shipItemsRepairToCountry
      let shipItemsRepairToZip = req.body.shipItemsRepairToZip
      let orders = req.body.orders

      const wb = xlsxStyle.utils.book_new()

      let borderStyle = {
        top: { style : "thin", color: "ff000000" }, 
        left: { style : "thin", color: "ff000000" }, 
        right: { style : "thin", color: "ff000000" }, 
        bottom: { style : "thin", color: "ff000000" } 
      }
    
      let row3 = [,
        {v: "Renaissance RMA Request Form", t: "s", s: { font: {name: "Calibri", sz: 20, bold: true}, alignment: {horizontal: "center"} }},
      ]
    
      let row4 = [
        {v: "RMA Number (provided by Renaissance)", t: "s", s: { font: {name: "Calibri", sz: 12, bold: true}, alignment: {horizontal: "center"}, 
        fill: { fgColor: { rgb:"ffd9e1f2" } }, 
        border: borderStyle 
      }},
        {v: "", t: "s", s: { font: {name: "Calibri", sz: 12, bold: true}, 
        fill: { fgColor: { rgb:"ffd9e1f2" } }, border: borderStyle }},
        {v: rmaNumber.toString(), t: "s", s: { font: {name: "Calibri", sz: 12, bold: true}, 
        border: borderStyle }},
      ]
    
      let row5 = [
        {v: "Date:", t: "s", s: { font: {name: "Calibri", sz: 12}, alignment: { horizontal: "right"}, 
        fill: { fgColor: { rgb:"ffffff00" } }, 
        border: borderStyle }},
        {v: "", t: "s", s: { font: {name: "Calibri", sz: 12}, 
        fill: { fgColor: { rgb:"ffffff00" } }, 
        border: borderStyle }},
        {v: date.toString(), t: "s", s: { font: {name: "Calibri", sz: 12}, alignment: { horizontal: "center"}, 
        fill: { fgColor: { rgb:"ffffff00" } }, 
        border: borderStyle }},,
        {v: "Email RMA Request to:", t: "s", s: { font: {name: "Calibri", sz: 12}, alignment: { horizontal: "left"}, fill: { fgColor: { rgb:"ffffff00" } }, 
        border: borderStyle }},
        {v: emailRMARequestTo.toString(), t: "s", s: { font: {name: "Calibri", sz: 12}, alignment: { horizontal: "left"}, fill: { fgColor: { rgb:"ffffff00" } }, 
        border: borderStyle }} 
      ]
    
      let row6 = [
        {v: "Requester contact info:", t: "s", s: { font: {name: "Calibri", sz: 12, bold: true}, alignment: {horizontal: "center"}, 
          fill: { fgColor: { rgb:"ffd9e1f2" } }, 
          border: borderStyle 
        } },
        {v: "", t: "s", s: { font: {name: "Calibri", sz: 12, bold: true}, alignment: {horizontal: "center"}, 
          fill: { fgColor: { rgb:"ffd9e1f2" } }, 
          border: borderStyle 
        } },
        {v: "", t: "s", s: { font: {name: "Calibri", sz: 12, bold: true}, alignment: {horizontal: "center"}, 
          fill: { fgColor: { rgb:"ffd9e1f2" } }, 
          border: borderStyle 
        } },,,
        {v: emailRMARequestTo2.toString(), l: { Target: "mailto:jdavis@renrns.com" }, t: "s", 
        s: { font: {sz: 10, color: {rgb: "ff0563c1"}, underline: true},
        fill: { fgColor: { rgb:"ffffff00" } },
        border: borderStyle } }
      ] 
      let row7 = [
        {v: "Name:", t: "s", s: { font: {name: "Calibri", sz: 12}, alignment: { horizontal: "right" },
        border: borderStyle}}, 
        {v: "", t: "s", s: { font: {name: "Calibri", sz: 12},
        border: borderStyle}}, 
        {v: requesterName.toString(), t: "s", s: { font: {name: "Calibri", sz: 12}, alignment: {horizontal: "center"},
        border: borderStyle}},, 
        {v: "Ship items for repair to:", t: "s", s: { font: {name: "Calibri", sz: 12},
        fill: { fgColor: { rgb:"ffd9e1f2" } },
        border: borderStyle}}, 
        {v: shipItemsRepairToName.toString(), t: "s", s: { font: {name: "Calibri", sz: 12},
        border: borderStyle}}
      ] 
      let row8 = [
        {v: "CSSL Name:", t: "s", s: { font: {name: "Calibri", sz: 12}, alignment: { horizontal: "right" },
        border: borderStyle}}, 
        {v: "", t: "s", s: { font: {name: "Calibri", sz: 12},
        border: borderStyle}}, 
        {v: requesterCSSLName.toString(), t: "s", s: { font: {name: "Calibri", sz: 12}, alignment: {horizontal: "center"},
        border: borderStyle}},, 
        {v: "", t: "s", s: { font: {name: "Calibri", sz: 12},
        border: borderStyle}}, 
        {v: shipItemsRepairToStreet.toString(), t: "s", s: { font: {name: "Calibri", sz: 12},
        border: borderStyle}}
      ]
    
      let row9 = [
        {v: "Email:", t: "s", s: { font: {name: "Calibri", sz: 12}, alignment: { horizontal: "right" },
        border: borderStyle}}, 
        {v: "", t: "s", s: { font: {name: "Calibri", sz: 12},
        border: borderStyle}}, 
        {v: requesterEmail.toString(), t: "s", s: { font: {name: "Calibri", sz: 12}, alignment: {horizontal: "center"},
        border: borderStyle}},, 
        {v: "", t: "s", s: { font: {name: "Calibri", sz: 12},
        border: borderStyle}}, 
        {v: shipItemsRepairToState.toString(), t: "s", s: { font: {name: "Calibri", sz: 12},
        border: borderStyle}}
      ]
    
      let row10 = [
        {v: "Phone:", t: "s", s: { font: {name: "Calibri", sz: 12}, alignment: { horizontal: "right" },
        border: borderStyle}}, 
        {v: "", t: "s", s: { font: {name: "Calibri", sz: 12},
        border: borderStyle}}, 
        {v: requesterPhone.toString(), t: "s", s: { font: {name: "Calibri", sz: 12}, alignment: {horizontal: "center"},
        border: borderStyle}}, ,
        {v: "", t: "s", s: { font: {name: "Calibri", sz: 12},
        border: borderStyle}}, 
        {v: shipItemsRepairToZip.toString(), t: "s", s: { font: {name: "Calibri", sz: 12},
        border: borderStyle}}
      ]
    
      let row11 = [
        {v: "", t: "s", s: { font: {name: "Calibri", sz: 12},
        border: borderStyle}},
        {v: "", t: "s", s: { font: {name: "Calibri", sz: 12},
        border: borderStyle}},
        {v: "", t: "s", s: { font: {name: "Calibri", sz: 12},
        border: borderStyle}},, 
        {v: "", t: "s", s: { font: {name: "Calibri", sz: 12},
        border: borderStyle}},
        {v: shipItemsRepairToCountry.toString(), t: "s", s: { font: {name: "Calibri", sz: 12},
        border: borderStyle}}
      ]
    
      let row12 = [
        {v: "Return shipping address for repaired or replaced parts:", t: "s", s: { font: {name: "Calibri", sz: 12, bold: true}, alignment: {horizontal: "center"}, 
          fill: { fgColor: { rgb:"ffd9e1f2" } }, 
          border: borderStyle 
        } },
        {v: "", t: "s", s: {  
          fill: { fgColor: { rgb:"ffd9e1f2" } }, 
          border: borderStyle 
        } },
        {v: "", t: "s", s: {  
          fill: { fgColor: { rgb:"ffd9e1f2" } }, 
          border: borderStyle 
        } },,
        {v: "", t: "s", s: { font: {name: "Calibri", sz: 12},
        border: borderStyle}},
        {v: "", t: "s", s: { font: {name: "Calibri", sz: 12},
        border: borderStyle}}
      ]  
    
      let row13 = [
        {v: "Attn to: ", t: "s", s: { font: {name: "Calibri", sz: 12}, alignment: { horizontal: "right" },
        border: borderStyle}}, 
        {v: "", t: "s", s: { font: {name: "Calibri", sz: 12},
        border: borderStyle}}, 
        {v: returnSAAttn.toString(), t: "s", s: { font: {name: "Calibri", sz: 12}, alignment: {horizontal: "center"},
        border: borderStyle}},,
        {v: "Instructions:", t: "s", s: { font: {name: "Calibri", sz: 12},
        fill: { fgColor: { rgb:"ffd9e1f2" } },
        border: borderStyle} },
        {v: "", t: "s", s: { font: {name: "Calibri", sz: 12},
        fill: { fgColor: { rgb:"ffd9e1f2" } },
        border: borderStyle} },
        {v: "", t: "s", s: { font: {name: "Calibri", sz: 12},
        fill: { fgColor: { rgb:"ffd9e1f2" } },
        border: borderStyle} },
        {v: "", t: "s", s: { font: {name: "Calibri", sz: 12},
        fill: { fgColor: { rgb:"ffd9e1f2" } },
        border: borderStyle} }
      ]  
    
      let row14 = [
        {v: "Street Address:  ", t: "s", s: { font: {name: "Calibri", sz: 12}, alignment: { horizontal: "right" },
        border: borderStyle}}, 
        {v: "", t: "s", s: { font: {name: "Calibri", sz: 12},
        border: borderStyle}}, 
        {v: returnSAStreetAddress, t: "s", s: { font: {name: "Calibri", sz: 12}, alignment: {horizontal: "center"},
        border: borderStyle}},, 
        {v: "1.  Fill in all fields on the left side of this form from Date down to Invoice information.", t: "s", s: { font: {name: "Calibri", sz: 12},
        border: borderStyle} }, 
        {v: "", t: "s", s: { font: {name: "Calibri", sz: 12},
        border: borderStyle}}, 
        {v: "", t: "s", s: { font: {name: "Calibri", sz: 12},
        border: borderStyle}}, 
        {v: "", t: "s", s: { font: {name: "Calibri", sz: 12},
        border: borderStyle}},
      ]  
    
      let row15 = [
        {v: "City, State & Zip:", t: "s", s: { font: {name: "Calibri", sz: 12}, alignment: { horizontal: "right" },
        border: borderStyle}}, 
        {v: "", t: "s", s: { font: {name: "Calibri", sz: 12},
        border: borderStyle}}, 
        {v: returnSACityStateZIP, t: "s", s: { font: {name: "Calibri", sz: 12}, alignment: {horizontal: "center"},
        border: borderStyle}}, ,
        {v: "2.  Enter as much or all information for each part being sent to Renaissance with only one part per line below.", t: "s", s: { font: {name: "Calibri", sz: 12},
        border: borderStyle} }, 
        {v: "", t: "s", s: { font: {name: "Calibri", sz: 12},
        border: borderStyle}}, 
        {v: "", t: "s", s: { font: {name: "Calibri", sz: 12},
        border: borderStyle}}, 
        {v: "", t: "s", s: { font: {name: "Calibri", sz: 12},
        border: borderStyle}},
      ]
    
      let row16 = [
        {v: "Invoice per CSSL Purchase Order", t: "s", s: { font: {name: "Calibri", sz: 12, bold: true}, alignment: { horizontal: "center"},
        fill: { fgColor: { rgb:"ffffff00" }  }, 
        border: borderStyle}},
        {v: "", t: "s", s: {  
          fill: { fgColor: { rgb:"ffffff00" } }, 
          border: borderStyle 
        } },
        {v: "", t: "s", s: {  
          fill: { fgColor: { rgb:"ffffff00" } }, 
          border: borderStyle 
        } },,
        {v: "3.  Email the completed RMA request form to the Order Entry address indicated above.", t: "s", s: { font: {name: "Calibri", sz: 12},
        border: borderStyle} }, 
        {v: "", t: "s", s: { font: {name: "Calibri", sz: 12},
        border: borderStyle}}, 
        {v: "", t: "s", s: { font: {name: "Calibri", sz: 12},
        border: borderStyle}}, 
        {v: "", t: "s", s: { font: {name: "Calibri", sz: 12},
        border: borderStyle}},
      ]  
    
      let row17 = [
        {v: "Purchase Order #   ", t: "s", s: { font: {name: "Calibri", sz: 12}, alignment: { horizontal: "right" }, 
        fill: { fgColor: { rgb:"ffffff00" } },
        border: borderStyle}}, 
        {v: "", t: "s", s: { font: {name: "Calibri", sz: 12},
        border: borderStyle}}, 
        {v: PO.toString(), t: "s", s: { font: {name: "Calibri", sz: 12}, alignment: {horizontal: "center"}, 
        fill: { fgColor: { rgb:"ffffff00" } },
        border: borderStyle}}, ,
        {v: "4.  When Renaissance assigns an RMA number and a copy of this form will be sent back to the requestor with the RMA # filled in at the top.", t: "s",s: { font: {name: "Calibri", sz: 12},
        border: borderStyle} }, 
        {v: "", t: "s", s: { font: {name: "Calibri", sz: 12},
        border: borderStyle}}, 
        {v: "", t: "s", s: { font: {name: "Calibri", sz: 12},
        border: borderStyle}}, 
        {v: "", t: "s", s: { font: {name: "Calibri", sz: 12},
        border: borderStyle}},
      ]  
    
      let row18 = [
        {v: "Purchase Order LINE # ", t: "s", s: { font: {name: "Calibri", sz: 12}, alignment: { horizontal: "right" }, 
        fill: { fgColor: { rgb:"ffffff00" } },
        border: borderStyle}}, 
        {v: "", t: "s", s: { font: {name: "Calibri", sz: 12},
        border: borderStyle}}, 
        {v: POLine.toString(), t: "s", s: { font: {name: "Calibri", sz: 12}, alignment: {horizontal: "center"}, 
        fill: { fgColor: { rgb:"ffffff00" } },
        border: borderStyle}}, ,
        {v: "5.  Send the items for repair to the Flower Mound TX Shipping address indicated above.", t: "s", s: { font: {name: "Calibri", sz: 12},
        border: borderStyle} }, 
        {v: "", t: "s", s: { font: {name: "Calibri", sz: 12},
        border: borderStyle}}, 
        {v: "", t: "s", s: { font: {name: "Calibri", sz: 12},
        border: borderStyle}}, 
        {v: "", t: "s", s: { font: {name: "Calibri", sz: 12},
        border: borderStyle}},
      ]  
    
      let row19 = [
        {v: "Email Invoice to:  ", t: "s", s: { font: {name: "Calibri", sz: 12}, alignment: { horizontal: "right" }, 
        fill: { fgColor: { rgb:"ffffff00" } },
        border: borderStyle}}, 
        {v: "", t: "s", s: { font: {name: "Calibri", sz: 12}, alignment: {horizontal: "center"}, 
        fill: { fgColor: { rgb:"ffffff00" } },
        border: borderStyle}},
        {v: attEmailInvoiceTo.toString(), l: { Target: "mailto:"+attEmailInvoiceTo.toString() }, t: "s", 
        s: { font: {sz: 10, color: {rgb: "ff0563c1"}, underline: true},
        fill: { fgColor: { rgb:"ffffff00" } }, alignment: { horizontal: "center" },
        border: borderStyle } },,
        {v: "", t: "s", s: { font: {name: "Calibri", sz: 12},
        border: borderStyle} }, 
        {v: "", t: "s", s: { font: {name: "Calibri", sz: 12},
        border: borderStyle}}, 
        {v: "", t: "s", s: { font: {name: "Calibri", sz: 12},
        border: borderStyle}}, 
        {v: "", t: "s", s: { font: {name: "Calibri", sz: 12},
        border: borderStyle}},
      ]
    
      let row21 = [
        {v: "Defective Parts", t: "s", s: { font: {name: "Calibri", sz: 12, bold: true},
        border: borderStyle} },
        {v: "", t: "s", s: { font: {name: "Calibri", sz: 12, bold: true},
        border: borderStyle} }
      ]
    
      let row24 = [
        {v: "Item #", t: "s", s: { font: {name: "Calibri", sz: 12, bold: true}, alignment: {horizontal: "center"}, 
          fill: { fgColor: { rgb:"ffd9e1f2" } }, 
          border: borderStyle 
        } },
        {v: "AT&T Part Number", t: "s", s: { font: {name: "Calibri", sz: 12, bold: true}, alignment: {horizontal: "center"}, 
          fill: { fgColor: { rgb:"ffd9e1f2" } }, 
          border: borderStyle 
        } },
        {v: "Manufacturer Part Number", t: "s", s: { font: {name: "Calibri", sz: 12, bold: true}, alignment: {horizontal: "center"}, 
          fill: { fgColor: { rgb:"ffd9e1f2" } }, 
          border: borderStyle 
        } },
        {v: "Manufacturer", t: "s", s: { font: {name: "Calibri", sz: 12, bold: true}, alignment: {horizontal: "center"}, 
          fill: { fgColor: { rgb:"ffd9e1f2" } }, 
          border: borderStyle 
        } },
        {v: "Part Description", t: "s", s: { font: {name: "Calibri", sz: 12, bold: true}, alignment: {horizontal: "center"}, 
          fill: { fgColor: { rgb:"ffd9e1f2" } }, 
          border: borderStyle 
        } },
        {v: "Asset Tag", t: "s", s: { font: {name: "Calibri", sz: 12, bold: true}, alignment: {horizontal: "center"}, 
          fill: { fgColor: { rgb:"ffd9e1f2" } }, 
          border: borderStyle 
        } },
        {v: "Serial Number", t: "s", s: { font: {name: "Calibri", sz: 12, bold: true}, alignment: {horizontal: "center"}, 
          fill: { fgColor: { rgb:"ffd9e1f2" } }, 
          border: borderStyle 
        } },
        {v: "Fault Description", t: "s", s: { font: {name: "Calibri", sz: 12, bold: true}, alignment: {horizontal: "center"}, 
          fill: { fgColor: { rgb:"ffd9e1f2" } }, 
          border: borderStyle 
        } },]

        let sheetRows = [,,row3,row4,,,row5,row6,row7,row8,row9,row10,row11,row12,row13,row14,row15,row16,row17,row18,row19,,row21,row24]

        orders.forEach(row => {
          let rowToEnter = [
            {v: row[""], t: "s", s: { font: {name: "Calibri", sz: 12}, alignment: { horizontal: "right" },
            border: borderStyle}},
            {v: row["_1"], t: "s", s: { font: {name: "Calibri", sz: 12},
            border: borderStyle}},
            {v: row["_2"], t: "s", s: { font: {name: "Calibri", sz: 12},
            border: borderStyle}},
            {v: row["_3"], t: "s", s: { font: {name: "Calibri", sz: 12},
            border: borderStyle}},
            {v: row["_4"], t: "s", s: { font: {name: "Calibri", sz: 12},
            border: borderStyle}},
            {v: row["_5"], t: "s", s: { font: {name: "Calibri", sz: 12},
            border: borderStyle}},
            {v: row["_6"], t: "s", s: { font: {name: "Calibri", sz: 12},
            border: borderStyle}},
            {v: row["_7"], t: "s", s: { font: {name: "Calibri", sz: 12},
            border: borderStyle}},]
          sheetRows.push(rowToEnter)
        });
    
      var wscols = [
        {wch: 12.67},
        {wch: 46.67},
        {wch: 39.33},
        {wch: 22.78},
        {wch: 37.67},
        {wch: 36.67},
        {wch: 35.11},
        {wch: 52.67} 
      ];
    
      const sheet = xlsxStyle.utils.aoa_to_sheet(sheetRows);
      
      //sheet["!ref"] = "A4:E21"
    
      sheet["!cols"] = wscols;
    
      sheet["!merges"] = []
      sheet["!merges"].push({s: {r:3, c:0}, e: {r:3, c:1}}, {s: {r: 6, c: 0}, e: {r: 6, c: 1}}, {s: {r: 7, c: 0}, e: {r: 7, c: 2}}, 
        {s: {r:2, c:1}, e: {r:2, c:2}}, {s: {r: 8, c: 0}, e: {r: 8, c: 1}}, {s: {r: 9, c: 0}, e: {r: 9, c: 1}}, 
        {s: {r: 10, c: 0}, e: {r: 10, c: 1}}, {s: {r: 11, c: 0}, e: {r: 11, c: 1}}, {s: {r: 17, c: 0}, e: {r: 17, c: 2}}, 
        {s: {r: 18, c: 0}, e: {r: 18, c: 1}}, {s: {r: 19, c: 0}, e: {r: 19, c: 1}}, {s: {r: 20, c: 0}, e: {r: 20, c: 1}}, 
        {s: {r: 12, c: 0}, e: {r: 12, c: 1}}, {s: {r: 14, c: 0}, e: {r: 14, c: 1}}, {s: {r: 15, c: 0}, e: {r: 15, c: 1}}, 
        {s: {r: 16, c: 0}, e: {r: 16, c: 1}}, {s: {r: 13, c: 0}, e: {r: 13, c: 2}}, {s: {r: 14, c: 4}, e: {r: 14, c: 7}},
        {s: {r: 15, c: 4}, e: {r: 15, c: 7}},{s: {r: 16, c: 4}, e: {r: 16, c: 7}},{s: {r: 17, c: 4}, e: {r: 17, c: 7}},
        {s: {r: 18, c: 4}, e: {r: 18, c: 7}},{s: {r: 19, c: 4}, e: {r: 19, c: 7}},{s: {r: 20, c: 4}, e: {r: 20, c: 7}},
        {s: {r: 22, c: 0}, e: {r: 22, c: 1}})
      
      xlsxStyle.utils.book_append_sheet(wb, sheet, "Sheet1");

      var today = new Date();
      var jsonData = {
        workbook:
          "Sample Orders Upload Spreadsheet " +
          today.getDate() +
          "-" +
          (today.getMonth() + 1) +
          "-" +
          today.getFullYear() +
          ".xlsx",
        sheets: [{ name: "Orders", data: [] }],
      };

      xlsxStyle.writeFile(wb, jsonData.workbook)

      const transporter = nodemailer.createTransport({
        host: "smtp.office365.com",
        port: 587,
        secure: false,
        auth: {
          user: process.env.email,
          pass: process.env.emailPass,
        },
      });
      const mailOptions = {
        from: process.env.email,
        to: ['ltomar@renrns.com','twaite@renrns.com'],
        subject: 'AT&T RAN order created',
        text: 'The AT&T RAN order spreadsheet attached contains the RMA number in Cell C4',
        attachments: [
          {
            filename: "Sample Orders Upload Spreadsheet " +
            today.getDate() +
            "-" +
            (today.getMonth() + 1) +
            "-" +
            today.getFullYear() +
            ".xlsx",
            contentType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
            path: "./Sample Orders Upload Spreadsheet " +
            today.getDate() +
            "-" +
            (today.getMonth() + 1) +
            "-" +
            today.getFullYear() +
            ".xlsx",
          },
        ],
      };
      transporter.sendMail(mailOptions);
    })
  }

  createATTRMANumber(app,db){
    app.get("/createATTRMANumber", (req,res) => {

      let query = `INSERT INTO sales.rma_assigned_numbers (contract_id, rma_public_string, assigned_date) 
      VALUES(
          (SELECT contract_id FROM customers.bids_and_contracts WHERE contract_name = 'AT&T RAN'),
          ((SELECT rma_prefix FROM customers.customers WHERE customer_name = 'AT&T RAN') 
          || CAST(( SELECT nextval('sales.rma_assigned_numbers_rma_id_seq') ) AS character varying(100))),
          LOCALTIMESTAMP
      ) RETURNING rma_public_string;`

      console.log(query)
      
      db.query(query, (err,data) => {
        if (err) {
          res.json({
            success: false,
            msg: "An error occurred while inserting the AT&T RMA number - " + err,
          })
        } else {
          let ActionTracker = new Atrack();

          let actionID = ActionTracker.trackAction(
            "Created AT&T RMA Number",
            query,
            "sales.rma_assigned_numbers",
            req.session.employeeID,
            req.session.permissions
          );

          res.json({
            success: true,
            rmaString: data.rows[0].rma_public_string,
          }) 
        }
      })
    })
  }

  createATTPreAlert(app,db){
    app.post("/createATTPreAlert", (req,res) => {

      let po = req.body.po
      let ATTPartNumber = req.body.ATTPartNumber
      let ManPartNumber = req.body.ManPartNumber
      let manufacturer = req.body.manufacturer
      let partDescription = req.body.partDescription
      let assetTag = req.body.assetTag
      let serialNumber = req.body.serialNumber
      let faultDescription = req.body.faultDescription
      let csslName = req.body.csslName
      let ATTRMANumber = req.body.ATTRMANumber

      let query = `INSERT INTO sales.att_ran_pre_alerts (warehouse_po_number, 
        att_part_number, manufacturer_part_number, manufacturer, part_description, 
        asset_tag, serial_number, fault_description, warehouse_id, rma_number) 
        VALUES (
        '`+po+`', '`+ATTPartNumber+`', 
        '`+ManPartNumber+`', '`+manufacturer+`', '`+partDescription+`', 
        '`+assetTag+`', '`+serialNumber+`', '`+faultDescription+`', 
        (SELECT warehouse_id FROM customers.warehouses 
          WHERE description ILIKE '%`+csslName+`%' LIMIT 1),
        '`+ATTRMANumber+`'        
      );
      
      UPDATE sales.order_tickets SET 
      work_order_name = CONCAT( split_part(work_order_name, '-', 1), '-', 
      (SELECT work_order_warehouse_id FROM customers.warehouses WHERE shipping_address_id = 
        (SELECT shipping_address_id FROM sales.customer_orders WHERE notes ILIKE '%`+po+`%' AND notes ILIKE '%`+serialNumber+`%' 
        AND notes ILIKE '%Repair%' LIMIT 1) ), '-',  split_part(work_order_name, '-', 2)) 
        WHERE customer_order_id = (SELECT customer_order_id FROM sales.customer_orders 
        WHERE notes ILIKE '%`+po+`%' AND notes ILIKE '%`+serialNumber+`%' AND notes ILIKE '%Repair%' LIMIT 1);
      
      UPDATE revenue_generation.work_orders SET 
      work_order_name = CONCAT( split_part(work_order_name, '-', 1), '-', 
      (SELECT work_order_warehouse_id FROM customers.warehouses WHERE shipping_address_id = 
        (SELECT shipping_address_id FROM sales.customer_orders WHERE notes ILIKE '%`+po+`%' AND notes ILIKE '%`+serialNumber+`%' 
        AND notes ILIKE '%Repair%' LIMIT 1) ), '-',  split_part(work_order_name, '-', 2)),
        notes = CONCAT(notes, '`+ATTRMANumber+` ') 
        WHERE customer_order_id = (SELECT customer_order_id FROM sales.customer_orders 
        WHERE notes ILIKE '%`+po+`%' AND notes ILIKE '%`+serialNumber+`%' AND notes ILIKE '%Repair%' LIMIT 1);
        
      UPDATE sales.customer_orders SET 
      notes = CONCAT(notes, ' `+ATTRMANumber+` ') 
      WHERE customer_order_id = (SELECT customer_order_id FROM sales.customer_orders 
      WHERE notes ILIKE '%`+po+`%' AND notes ILIKE '%`+serialNumber+`%' AND notes ILIKE '%Repair%' LIMIT 1)
      `

      console.log(query)
      
      db.query(query, (err,data) => {
        if (err) {
          res.json({
            success: false,
            msg: "An error occurred while inserting the AT&T RAN Pre Alert and the assigned RMA number - " + err,
          })
        } else {
          let ActionTracker = new Atrack();

          let actionID = ActionTracker.trackAction(
            "Created AT&T RAN Pre Alert",
            query,
            "sales.att_ran_pre_alerts",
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

  getBillingAddressFromCSSL(app,db){
    app.post("/getBillingAddressFromCSSL", (req,res) => {
      let csslName = req.body.csslName

      let query = `SELECT CONCAT(street_1, '@', postal_code) AS "billingAddress" FROM organization.addresses 
      WHERE address_id = (SELECT billing_address_id FROM customers.warehouses WHERE description ILIKE '%`+csslName+`%' LIMIT 1)`
      console.log(query)
      
      db.query(query, (err,data) => {
        if (err) {
          res.json({
            success: false,
            msg: "An error occurred while pulling the billing address for the AT&T CSSL Location " + csslName + " - " + err,
          })
        } else {
          if (data.rows[0].billingAddress){
            res.json({
              success: true,
              billingAddress: data.rows[0].billingAddress,
            })
          } else {
            res.json({
              success: false,
              msg: "There is no "+jobType+" price for the SKU "+sku+" and SLA "+contractName,
            })
          }
        }
      })
    })
  }

  getSLAPrice(app,db){
    app.post("/getSLAPrice", (req,res) => {
      
      let sku = req.body.sku ? req.body.sku : ""
      let jobType = req.body.jobType ? req.body.jobType : ""
      let contractName = req.body.contractName ? req.body.contractName : ""

      let query = `SELECT price FROM customers.prices WHERE 
      contract_id = (SELECT contract_id FROM customers.bids_and_contracts WHERE contract_name ILIKE '%`+contractName+`%' LIMIT 1) AND
      job_type_id = (SELECT job_type_id FROM customers.job_types WHERE job_type = '`+jobType+`') AND
      product_revision_id = (SELECT revision_id FROM products_and_inventory.product_revisions WHERE product_id = 
        (SELECT product_id FROM products_and_inventory.products WHERE stock_keeping_unit = '`+sku+`' LIMIT 1) LIMIT 1) LIMIT 1`
      
      db.query(query, (err,data) => {
        if (err) {
          res.json({
            success: false,
            msg: "An error occurred while pulling the SLA price for the SKU " + sku + ", job type " + jobType + " and SLA " + contractName + " - " + err,
          })
        } else {
          if (data.rows[0].price){
            res.json({
              success: true,
              price: data.rows[0].price,
            })
          } else {
            res.json({
              success: false,
              msg: "There is no "+jobType+" price for the SKU "+sku+" and SLA "+contractName,
            })
          }
        }
      })
    })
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

  checkMaxNoOfRepairs(app,db){
    app.post("/checkMaxNoOfRepairs", (req,res) => {
      
      let sku = req.body.sku?req.body.sku:""

      let query = `SELECT (SELECT COUNT(*) FROM sales.order_tickets WHERE part_number = '`+sku+`') - 
      max_no_of_repairs AS repairsExceeded FROM products_and_inventory.products WHERE stock_keeping_unit = '`+sku+`'`
      
      db.query(query, (err,data) => {
        if (err) {
          res.json({
            success: false,
            msg: "An error occurred while determining if the max # of repairs was exceeded for the SKU " + sku + " - " + err,
          })
        } else {
          if (data.rows[0].repairsExceeded >= 0){
            res.json({
              success: true,
              maxNoOfRepairsExceeded: true,
            })
          } else {
            res.json({
              success: true,
              maxNoOfRepairsExceeded: false,
            })
          }
        }
      })
    })
  }

  checkWarranty(app,db){
    app.post("/checkWarranty", (req,res) => {
      
      let sN = req.body.sN?req.body.sN:""

      let query = `SELECT TO_CHAR(ot.shipping_date + INTERVAL '1 day' * max(coalesce(bc.warranty_period, 0)), 'yyyy-mm-dd') AS "warrantyExpiryDate" 
      FROM sales.order_tickets ot 
      JOIN sales.customer_orders co ON co.customer_order_id = ot.customer_order_id 
      JOIN customers.bids_and_contracts bc ON bc.contract_id = co.contract_id 
      WHERE co.notes ILIKE '%WARRANTY%' AND co.notes ILIKE '%`+sN+`%'
      GROUP BY co.order_date, ot.shipping_date 
      ORDER BY co.order_date ASC LIMIT 1`
      
      db.query(query, (err,data) => {
        if (err) {
          res.json({
            success: false,
            msg: "An error occurred while querying the warranty expiry date of the SN " + sN + " - " + err,
          })
        } else if (data.rowCount > 0) {
          res.json({
            success: true,
            warrantyExpiryDate: data.rows[0].warrantyExpiryDate,
          })
        } else if (data.rowCount === 0){
          res.json({
            success: true,
            warrantyExpiryDate: null,
          })
        }
      })
    })
  }

  getSNHistoricalSKUs(app,db){
    app.post("/getSNHistoricalSKUs", (req,res) => {

      let pageIndex = 0;
      if (!isNaN(req.body.pageIndex)) {
        pageIndex = req.body.pageIndex;
      }
      let pageSize = 10;
      if (!isNaN(req.body.pageSize)) {
        pageSize = req.body.pageSize;
      }
      
      let sN = req.body.sN
      let jobTypeFilter = req.body.jobTypeFilter?req.body.jobTypeFilter:""

      let query = `SELECT (SELECT COUNT(*) 
      FROM sales.order_tickets ot 
      JOIN sales.customer_orders co ON co.customer_order_id = ot.customer_order_id 
      JOIN revenue_generation.work_orders wo ON wo.customer_order_id = ot.customer_order_id 
      JOIN sales.customer_order_statuses cos ON cos.status_id = co.status_id 
      JOIN customers.job_types jt ON jt.job_type_id = wo.job_type_id 
      WHERE jt.job_type ILIKE '%`+jobTypeFilter+`%' AND ot.serial_number = '`+sN+`' AND cos.name = 'Closed') AS total, json_agg(sns) AS "sNHistory" FROM (SELECT 
        co.purchase_order AS "pO", ot.work_order_name AS "wON", ot.part_number AS sku, ot.customer_order_id AS "rentrackLiveCOID", 
        TO_CHAR(ot.shipping_date, 'yyyy-mm-dd') AS "shippingDate", jt.job_type AS "jobType" 
        FROM sales.order_tickets ot 
        JOIN sales.customer_orders co ON co.customer_order_id = ot.customer_order_id 
        JOIN revenue_generation.work_orders wo ON wo.customer_order_id = ot.customer_order_id 
        JOIN sales.customer_order_statuses cos ON cos.status_id = co.status_id 
        JOIN customers.job_types jt ON jt.job_type_id = wo.job_type_id 
        WHERE jt.job_type ILIKE '%`+jobTypeFilter+`%' AND ot.serial_number = '`+sN+`' AND cos.name = 'Closed'
        ORDER BY co.purchase_order LIMIT `+pageSize+` OFFSET `+pageIndex*pageSize+`) sns`
      
      db.query(query, (err,data) => {
        if (err) {
          res.json({
            success: false,
            msg: "An error occurred while querying the order history of SN " + sN + " - " + err,
          })
        } else if (data.rowCount > 0) {
          res.json({
            success: true,
            sNHistoryRows: data.rows[0].sNHistory,
            total: data.rows[0].total,
          })
        } else if (data.rowCount === 0){
          res.json({
            success: true,
            sNHistoryRows: [],
          })
        }
      })
    })
  }

  getUnitActionRouteNames(app,db){
    app.get("/getUnitActionRouteNames", (req,res) => {

      let query = `SELECT json_agg(uarn) AS "routeNames" FROM (SELECT route_id AS id, CONCAT(route_name, ' (', routing_reference, ')') AS name 
      FROM revenue_generation.unit_action_route_names) uarn`

      db.query(query, (err,data) => {
        if (err) {
          res.json({
            success: false,
            msg: "An error occurred while querying the unti action route names - " + err,
          })
        } else {
          res.json({
            success: true,
            routeNames: data.rows[0].routeNames,
          })
        }
      })
    })
  }

  getMTIMECienaCount(app,db){
    app.post("/getMTIMECienaCount", (req,res) => {

      let sku = ``

      if (req.body.sku){
        sku = req.body.sku
      }
      
      let query = `SELECT COUNT(*) AS total FROM public.historical_actions 
      WHERE (action_sql ILIKE 'CALL sales.create_co_wo_ot%' OR action_sql ILIKE 'CALL sales.create_co_ot%')
      AND action_sql ILIKE '%`+sku+`%' AND action_sql ILIKE '%Ciena%'`

      dbHouse.query(query, (err,data) => {
        if (err) {
          res.json({
            success: false,
            msg: "An error occurred while querying the number of times the sku has arrived in our facilities for Ciena - " + err,
          })
        } else {
          res.json({
            success: true,
            total: data.rows[0].total,
          })
        }
      })
    })
  }

  existsSNinCONotes(app,db){
    app.post("/existsSNinCONotes", (req, res) => {

      let sN = req.body.sN

      let query = `SELECT json_agg(sns) AS "sNs" FROM (SELECT * FROM sales.customer_orders cos 
        JOIN revenue_generation.work_orders wos ON wos.customer_order_id = cos.customer_order_id 
        WHERE cos.status_id NOT IN (SELECT status_id FROM sales.customer_order_statuses WHERE name != 'Cancelled' AND name != 'Shipped') 
        AND wos.status_id NOT IN (SELECT status_id FROM revenue_generation.work_order_statuses WHERE name != 'Finalized') 
        AND cos.notes ILIKE '%`+sN+`%') sns`

      db.query(query, (err,data) => {
        if (err) {
          res.json({
            success: false,
            msg: "An error occurred while checking for existing serial numbers in the CO Notes - " + err,
          })
        } else {
          res.json({
            success: true,
            sNs: data.rows[0].sNs,
          })
        }
      })
    })
  }

  existsSNActive(app,db){
    app.post("/existsSNActive", (req, res) => {

      let sN = req.body.sN

      let query = `SELECT json_agg(sns) AS "sNs" FROM (SELECT * FROM sales.order_tickets ots 
        LEFT JOIN sales.customer_orders cos ON cos.customer_order_id = ots.customer_order_id 
        JOIN revenue_generation.work_orders wos ON wos.work_order_id = ots.work_order_id 
        WHERE cos.status_id NOT IN (SELECT status_id FROM sales.customer_order_statuses WHERE name != 'Cancelled' AND name != 'Shipped') 
        AND wos.status_id NOT IN (SELECT status_id FROM revenue_generation.work_order_statuses WHERE name != 'Finalized') 
        AND ots.serial_number = '`+sN+`') sns`

      db.query(query, (err,data) => {
        if (err) {
          res.json({
            success: false,
            msg: "An error occurred while checking for existing active serial numbers - " + err,
          })
        } else {
          res.json({
            success: true,
            sNs: data.rows[0].sNs,
          })
        }
      })
    })
  }

  existsSN(app,db){
    app.post("/existsSN", (req, res) => {

      let sN = req.body.sN

      let query = `SELECT json_agg(sns) AS "sNs" FROM (SELECT * FROM sales.customer_orders 
        WHERE status_id NOT IN (SELECT status_id FROM sales.customer_order_statuses WHERE name NOT ILIKE '%Cancelled%') 
        AND notes ILIKE '%`+sN+`%') sns`

      db.query(query, (err,data) => {
        if (err) {
          res.json({
            success: false,
            msg: "An error occurred while checking for existing serial numbers - " + err,
          })
        } else {
          res.json({
            success: true,
            sNs: data.rows[0].sNs,
          })
        }
      })
    })
  }

  CalculatePrice(app,db){
    app.post("/CalculatePrice", (req, res) => {

      let mpn = req.body.mpn
      let customerName = req.body.customerName
      let clei = req.body.clei
      let type = req.body.type

      let query = `SELECT price AS price FROM customers.prices WHERE 

      contract_id = (SELECT contract_id FROM customers.bids_and_contracts WHERE customer_id = (SELECT customer_id FROM customers.customers WHERE customer_name = '`+customerName+`') AND 
      job_type_id = (SELECT job_type_id FROM customers.job_types WHERE job_type = '`+type+`') LIMIT 1) AND 

      job_type_id = (SELECT job_type_id FROM customers.job_types WHERE job_type = '`+type+`') AND 

      product_revision_id = (SELECT revision_id FROM products_and_inventory.product_revisions WHERE 
        product_id = (SELECT product_id FROM products_and_inventory.products WHERE clei7 = '`+clei+`' OR stock_keeping_unit = '`+mpn+`' LIMIT 1) LIMIT 1) 

      LIMIT 1`

      db.query(query, (err,data) => {
        if (err) {
          res.json({
            success: false,
            msg: "An error occurred while checking for existing prices - " + err,
          })
        } else {
          res.json({
            success: true,
            price: data.rows[0].price,
          })
        }
      })
    })
  }

  CheckExistsT005(app,db){
    app.post("/CheckExistsT005", (req, res) => {
      let whName = req.body.whName

      let query = `SELECT json_agg(whs) AS "warehouses" FROM (SELECT * FROM products_and_inventory.warehouses WHERE wh_name = '`+whName+`') whs`

      db.query(query, (err,data) => {
        if (err) {
          res.json({
            success: false,
            msg: "An error occurred while checking for existing warehouses with the name "+whName+" - " + err,
          })
        } else {
          res.json({
            success: true,
            warehouses: data.rows[0].warehouses,
          })
        }
      })
    })
  }

  existsPOandSNcombo(app,db){
    app.post("/existsPOandSNcombo", (req, res) => {
      let pO = req.body.pO
      let sN = req.body.sN

      let query = `SELECT json_agg(posn) AS "pOsNcombos" FROM (SELECT *
      FROM sales.order_tickets OT 
      JOIN sales.customer_orders COS ON COS.customer_order_id = OT.customer_order_id 
      WHERE COS.status_id NOT IN (SELECT status_id FROM sales.customer_order_statuses WHERE name != 'Cancelled') 
      AND COS.purchase_order = '` + pO + `' AND OT.serial_number = '` + sN + `') posn`

      db.query(query, (err,data) => {
        if (err) {
          res.json({
            success: false,
            msg: "An error occurred while checking for existing PO + SN combos with "+pO+" and "+sN+" - " + err,
          })
        } else {
          res.json({
            success: true,
            pOsNcombos: data.rows[0].pOsNcombos,
          })
        }
      })
    })
  }

  existsPO(app,db){
    app.post("/existsPO", (req, res) => {
      let pO = req.body.pO

      let checkQuery = `SELECT json_agg(pos) AS "purchaseOrders" FROM (SELECT * 
      FROM sales.order_tickets OT 
      JOIN sales.customer_orders COS ON COS.customer_order_id = OT.customer_order_id 
      WHERE COS.status_id NOT IN (SELECT status_id FROM sales.customer_order_statuses WHERE name = 'Cancelled') AND COS.purchase_order = '` + pO + `') pos`

      db.query(checkQuery, (err,data) => {
        if (err) {
          res.json({
            success: false,
            msg: "An error occurred while checking for existing POs with "+pO+" - " + err,
          })
        } else {
          res.json({
            success: true,
            purchaseOrders: data.rows[0].purchaseOrders,
          })
        }
      })
    })
  }

  CheckAssemblyAdvance(app,db){
    app.post("/CheckAssemblyAdvance", (req, res) => {
      let sku = req.body.sku

      let checkQuery = `SELECT * FROM T051_BOM_ITEMS JOIN T050_ASSEMBLIES ON C051_ASSEMBLY_ID = C050_ASSEMBLY_ID ` +
      `WHERE C051_PRODUCT_ID = (SELECT TOP 1 C002_PRODUCT_ID FROM T002_PRODUCTS WHERE C002_PRODUCT_SKU = 'R-` + sku + `' and c002_active = 1)`

      advanceDB.query(checkQuery, (err,data) => {
        if (err) {
          res.json({
            success: false,
            msg: "An error occurred while querying all assemblies with sku "+sku+" - " + err,
          })
        } else {
          res.json({
            success: true,
            products: data.rows[0].products,
          })
        }
      })
    })
  }

  CheckAssemblyAdvance2(app,db){
    app.post("/CheckAssemblyAdvance2", (req, res) => {
      let sku = req.body.sku

      let checkQuery = `SELECT * FROM T051_BOM_ITEMS JOIN T050_ASSEMBLIES ON C051_ASSEMBLY_ID = C050_ASSEMBLY_ID ` +
      `WHERE C051_PRODUCT_ID = (SELECT TOP 1 C002_PRODUCT_ID FROM T002_PRODUCTS WHERE C002_PRODUCT_SKU = 'R-` + sku + `' and c002_active = 1)`

      advance2DB.query(checkQuery, (err,data) => {
        if (err) {
          res.json({
            success: false,
            msg: "An error occurred while querying all assemblies with sku "+sku+" - " + err,
          })
        } else {
          res.json({
            success: true,
            products: data.rows[0].products,
          })
        }
      })
    })
  }

  CheckProductExistsRDash(app,db){
    app.post("/CheckProductExistsRDash", (req, res) => {
      let sku = req.body.sku

      let checkQuery = `SELECT json_agg(prs) AS "products" FROM (SELECT * FROM products_and_inventory.products WHERE stock_keeping_unit = 'R-`+sku+`') prs`

      db.query(checkQuery, (err,data) => {
        if (err) {
          res.json({
            success: false,
            msg: "An error occurred while querying all products - " + err,
          })
        } else {
          res.json({
            success: true,
            products: data.rows[0].products,
          })
        }
      })
    })
  }

  CheckProductExists(app,db){
    app.post("/CheckProductExists", (req, res) => {
      let sku = req.body.sku

      let checkQuery = `SELECT json_agg(prs) AS "products" FROM (SELECT * FROM products_and_inventory.products WHERE stock_keeping_unit = '`+sku+`' OR stock_keeping_unit = '`+sku.replace("R-","")+`') prs`
      console.log(checkQuery)
      db.query(checkQuery, (err,data) => {
        if (err) {
          res.json({
            success: false,
            msg: "An error occurred while querying all products - " + err,
          })
        } else {
          console.log(data.rows[0])
          res.json({
            success: true,
            products: data.rows[0].products,
          })
        }
      })
    })
  }

  addOrderToSnag(app,db){
    app.post("/addOrderToSnag", (req,res) => {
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
                let contractName = req.body.contractName
                let customerName = req.body.customerName
                let sku = req.body.sku
                let jobTypeName = req.body.jobTypeName
                let pO = req.body.pO
                let sN = req.body.sN
                let userID = req.body.userID
                let userEmail = req.body.userEmail?req.body.userEmail:""
                let description = req.body.userEmail?req.body.description:""
                let reason = req.body.reason
                let notes = req.body.notes

                let insertQuery = `INSERT INTO sales.snag_list (contract_id, customer_id, purchase_order, sku, serial_number, snag_date, workstation_id, employee_id, snag_category_id, status_id, warranty, snag_notes) 
                VALUES (

                  (SELECT contract_id FROM customers.bids_and_contracts WHERE contract_name = '`+contractName+`' OR (customer_id = (
                    SELECT customer_id FROM customers.customers WHERE customer_name = '`+customerName+`'
                  ) AND job_type_id = (
                    SELECT job_type_id FROM customers.job_types WHERE job_type = '`+jobTypeName+`'
                  ) ) LIMIT 1
                  ), 

                  (SELECT customer_id FROM customers.customers WHERE customer_name = '`+customerName+`'),
                  '`+pO+`', '`+sku+`', '`+sN+`', current_timestamp, 

                  (SELECT workstation_id FROM organization.workstations WHERE workstation_name ILIKE `+jobTypeName+` ORDER BY workstation_name LIMIT 1), 
                  `+userID.toString()+`, (SELECT snag_category_id FROM sales.snag_category WHERE snag_category_name = 'Customer Error'), 
                  (SELECT status_id FROM sales.snag_status WHERE status_name = 'Snagged'), 
                  
                  (SELECT warranty_period::VARCHAR FROM customers.bids_and_contracts WHERE contract_name = '`+contractName+`' OR (customer_id = (
                    SELECT customer_id FROM customers.customers WHERE customer_name = '`+customerName+`'
                  ) AND job_type_id = (
                    SELECT job_type_id FROM customers.job_types WHERE job_type = '`+jobTypeName+`'
                  ) ) LIMIT 1
                  ), 

                  '`+notes+`'

                )`
                console.log(insertQuery)
                db.query(insertQuery, (err1,data1) => {
                  if (err1) {
                    res.json({
                      success: false,
                      msg: "An error occurred while inserting the order (with no pricing among the active SLAs) into the snag list - " + err1,
                    })
                  } else {
                    let ActionTracker = new Atrack();
          
                    let actionID = ActionTracker.trackAction(
                      "Created snag entry for attempted order entry for the following: Serial Number - " + sN + ", PO# - " + pO + ", SKU - " + sku,
                      insertQuery,
                      "sales.customer_orders",
                      req.session.employeeID,
                      req.session.permissions
                    );

                    this.sendEmail(
                      userEmail,
                      reason,
                      description + " \n\nIf you did not request this, please ignore this email and your password will remain the same.\n\nUltra Magnus"
                    );

                    res.json({
                      success: true,
                    })
                  }
                })
              }
            }
          }
        )
      }
    })
  }

  searchExistingPricing(app,db){
    app.post("/searchExistingPricing", (req, res) => {
      
      let customerName = req.body.customerName
      let jobTypeName = req.body.jobTypeName
      let sku = req.body.sku
      let contractName = req.body.contractName

      let searchQuery = `SELECT json_agg(prs) AS "prices" FROM (SELECT pr.price AS "price", cs.status_name AS "status" FROM customers.prices pr 
      JOIN customers.bids_and_contracts bc 
      ON bc.contract_id = pr.contract_id 
      JOIN customers.customers cus 
      ON cus.customer_id = bc.customer_id 
      JOIN customers.job_types jt 
      ON jt.job_type_id = pr.job_type_id 
      JOIN products_and_inventory.product_revisions prev 
      ON prev.revision_id = pr.product_revision_id 
      JOIN products_and_inventory.products prod 
      ON prod.product_id = prev.product_id 
      JOIN customers.contract_status cs 
      ON cs.status_id = bc.status_id 
      WHERE cus.customer_name ILIKE '%`+customerName+`%' 
      AND jt.job_type ILIKE '%`+jobTypeName+`%' 
      AND prod.stock_keeping_unit ILIKE '%`+sku+`%' 
      AND cs.status_name IN ('SLA Active','Warranty Validation Only') 
      AND bc.contract_name ILIKE '%`+contractName+`%' LIMIT 1) prs`
      console.log(searchQuery)
      db.query(searchQuery, (err,data) => {
        if (err) {
          res.json({
            success: false,
            msg: "An error occurred while querying the prices from the pricing list for the given customer, job type and sku combination - " + err,
          })
        } else {
          console.log(data.rows[0])
          res.json({
            success: true,
            prices: data.rows[0].prices,
          })
        }
      })
    })
  }

  getCurrentAPMaxWOID(app,db){
    app.post("/getCurrentAPMaxWOID", (req,res) => {
      let location = req.body.location
      let dbName = "Advance"
      //Leave this for debugging
      dbName = "Advance4"
      if (location === "Dallas"){
        dbName = "Advance2"
        //Leave this for debugging
        dbName = "Advance5"
      }
      let query = `SELECT current_max_wo_id AS "maxWOID" FROM advance_pro.max_ap_wo_id WHERE db_name = '` + dbName + `'`

      dbHouse.query(query, (err,data) => {
        if (err) {
          res.json({
            success: false,
            msg: "An error occurred while querying the current maximum work order ID in "+dbName+" - " + err,
          })
        } else {
          res.json({
            success: true,
            maxWOID: data.rows[0].maxWOID,
          })
        }
      })
    })
  }

  createCO_WO_OT(app,db){
    app.post("/createCO_WO_OT", (req,res) => {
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
                let pO = req.body.pO
                let sku = req.body.sku
                let sN = req.body.sN
                let jobType = req.body.jobType
                let warehouse = req.body.warehouse
                let qty = req.body.qty
                let shippingAddress = req.body.shippingAddress
                let cuN = req.body.cuN
                let billingAddress = req.body.billingAddress
                let pr = req.body.pr
                let salesRep = req.body.salesRep
                let cuNotes = req.body.cuNotes
                let location = req.body.location
                let currencyType = req.body.currencyType
                let contractName = req.body.contractName
                let MTIMECount = req.body.MTIMECount
                let VZWNprefix = req.body.VZWNprefix
                let attn = req.body.attn

                let query = `CALL sales.create_co_wo_ot(CAST('`+cuN+`' AS VARCHAR), CAST('`+pO+`' AS VARCHAR), CAST('`+billingAddress+`' AS VARCHAR), CAST('`+shippingAddress+`' AS VARCHAR), 
                CAST('`+pr+`' AS MONEY), CAST('`+salesRep+`' AS VARCHAR), CAST('`+sN+`' AS VARCHAR), CAST('`+jobType.substring(0,1).toUpperCase() + jobType.substring(1).toLowerCase()+`' AS VARCHAR), CAST('`+sku+`' AS VARCHAR), CAST(`+qty+` AS SMALLINT), CAST('`+warehouse+`' AS VARCHAR), 
                CAST('`+cuNotes+`' AS VARCHAR), CAST('`+currencyType+`' AS VARCHAR), CAST('`+contractName+`' AS VARCHAR) ); `

                if (cuN.toUpperCase().includes("CIENA")) { //For Ciena orders only, append MTIME and the number of times the given Ciena unit has already been in our facilities
                  query = query + `UPDATE sales.order_tickets SET work_order_name = CONCAT('MTIME`+MTIMECount.toString()+`-', work_order_name) WHERE serial_number = '`+sN+`' AND customer_order_id IN 
                  (SELECT customer_order_id FROM sales.customer_orders WHERE purchase_order = '`+pO+`');`
                  query = query + `UPDATE revenue_generation.work_orders SET work_order_name = CONCAT('MTIME`+MTIMECount.toString()+`-', work_order_name) WHERE serial_number = '`+sN+`' AND notes ILIKE '%`+pO+`%';`
                }

                //For Verizon Nokia Orders only
                if (cuN.toUpperCase().includes("VERIZON NOKIA")) {
                  query = query + `UPDATE sales.order_tickets SET work_order_name = CONCAT('`+VZWNprefix.toString()+`', REPLACE(work_order_name, 'VZWN-', '')) WHERE serial_number = '`+sN+`' AND customer_order_id IN 
                  (SELECT customer_order_id FROM sales.customer_orders WHERE purchase_order = '`+pO+`');`
                  query = query + `UPDATE revenue_generation.work_orders SET work_order_name = CONCAT('`+VZWNprefix.toString()+`', REPLACE(work_order_name, 'VZWN-', '')) WHERE serial_number = '`+sN+`' AND notes ILIKE '%`+pO+`%';`
                }
          
                db.query(query, (err1,data1) => {
                  console.log(err1)
                  if (err1){
                    res.json({
                      success: false,
                      msg: "An error occurred while executing the customer order + work order + order ticket creation for the current item with SN " + sN + " - " + err1,
                    })
                  } else {
                    let ActionTracker = new Atrack();
          
                    let actionID = ActionTracker.trackAction(
                      "Created customer order for SN " + sN + " in PO# " + pO,
                      query,
                      "sales.customer_orders",
                      req.session.employeeID,
                      req.session.permissions
                    );
          
                    actionID = ActionTracker.trackAction(
                      "Created work order for SN " + sN + " in PO# " + pO,
                      query,
                      "revenue_generation.work_orders",
                      req.session.employeeID,
                      req.session.permissions
                    );
          
                    actionID = ActionTracker.trackAction(
                      "Created order ticket for SN " + sN + " in PO# " + pO,
                      query,
                      "sales.order_tickets",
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
        }
    })
  }

  createCO_OT(app,db){
    app.post("/createCO_OT", (req,res) => {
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
                let pO = req.body.pO
                let sku = req.body.sku
                let sN = req.body.sN
                let jobType = req.body.jobType
                let warehouse = req.body.warehouse
                let qty = req.body.qty
                let shippingAddress = req.body.shippingAddress
                let cuN = req.body.cuN
                let billingAddress = req.body.billingAddress
                let pr = req.body.pr
                let salesRep = req.body.salesRep
                let cuNotes = req.body.cuNotes
                let location = req.body.location
                let currencyType = req.body.currencyType
                let contractName = req.body.contractName
                let attn = req.body.attn

                let query = ``

                if (attn !== ""){
                  query = query + `DO $$
                  BEGIN
                    PERFORM * FROM organization.addresses 
                    WHERE street_2 ILIKE '%`+attn+`%' 
                    AND street_1 = '`+shippingAddress.split('@')[0]+`' 
                    AND postal_code = '`+shippingAddress.split('@')[1]+`'
                    AND address_type_id = (SELECT address_type_id FROM organization.address_type WHERE address_type_string = 'Shipping');
                    
                    IF NOT FOUND THEN
                      INSERT INTO organization.addresses (suite, street_1, street_2, city, state_province, country, postal_code, entity_id, address_type_id, address_status_id) 
                      VALUES ( 
                        (SELECT suite FROM organization.addresses WHERE street_1 = '`+shippingAddress.split('@')[0]+`' AND postal_code = '`+shippingAddress.split('@')[1]+`' 
                        AND address_type_id = (SELECT address_type_id FROM organization.address_type WHERE address_type_string = 'Shipping') LIMIT 1),
                        '`+shippingAddress.split('@')[0]+`', '`+attn+`',
                        (SELECT city FROM organization.addresses WHERE street_1 = '`+shippingAddress.split('@')[0]+`' AND postal_code = '`+shippingAddress.split('@')[1]+`' 
                        AND address_type_id = (SELECT address_type_id FROM organization.address_type WHERE address_type_string = 'Shipping') LIMIT 1),
                        (SELECT state_province FROM organization.addresses WHERE street_1 = '`+shippingAddress.split('@')[0]+`' AND postal_code = '`+shippingAddress.split('@')[1]+`' 
                        AND address_type_id = (SELECT address_type_id FROM organization.address_type WHERE address_type_string = 'Shipping') LIMIT 1),
                        (SELECT country FROM organization.addresses WHERE street_1 = '`+shippingAddress.split('@')[0]+`' AND postal_code = '`+shippingAddress.split('@')[1]+`' 
                        AND address_type_id = (SELECT address_type_id FROM organization.address_type WHERE address_type_string = 'Shipping') LIMIT 1),
                        '`+shippingAddress.split('@')[1]+`', 
                        (SELECT customer_id FROM customers.customers WHERE customer_name = '`+cuN+`' LIMIT 1), 
                        (SELECT address_type_id FROM organization.address_type WHERE address_type_string = 'Shipping'), 1
                      )
                    END IF;
                  END $$; 
                  DO $$
                  BEGIN
                    PERFORM * FROM organization.addresses 
                    WHERE street_2 ILIKE '%`+attn+`%' 
                    AND street_1 = '`+billingAddress.split('@')[0]+`' 
                    AND postal_code = '`+billingAddress.split('@')[1]+`'
                    AND address_type_id = (SELECT address_type_id FROM organization.address_type WHERE address_type_string = 'Billing');
                    
                    IF NOT FOUND THEN
                      INSERT INTO organization.addresses (suite, street_1, street_2, city, state_province, country, postal_code, entity_id, address_type_id, address_status_id) 
                      VALUES ( 
                        (SELECT suite FROM organization.addresses WHERE street_1 = '`+billingAddress.split('@')[0]+`' AND postal_code = '`+billingAddress.split('@')[1]+`' 
                        AND address_type_id = (SELECT address_type_id FROM organization.address_type WHERE address_type_string = 'Billing') LIMIT 1),
                        '`+billingAddress.split('@')[0]+`', '`+attn+`',
                        (SELECT city FROM organization.addresses WHERE street_1 = '`+billingAddress.split('@')[0]+`' AND postal_code = '`+billingAddress.split('@')[1]+`' 
                        AND address_type_id = (SELECT address_type_id FROM organization.address_type WHERE address_type_string = 'Billing') LIMIT 1),
                        (SELECT state_province FROM organization.addresses WHERE street_1 = '`+billingAddress.split('@')[0]+`' AND postal_code = '`+billingAddress.split('@')[1]+`' 
                        AND address_type_id = (SELECT address_type_id FROM organization.address_type WHERE address_type_string = 'Billing') LIMIT 1),
                        (SELECT country FROM organization.addresses WHERE street_1 = '`+billingAddress.split('@')[0]+`' AND postal_code = '`+billingAddress.split('@')[1]+`' 
                        AND address_type_id = (SELECT address_type_id FROM organization.address_type WHERE address_type_string = 'Billing') LIMIT 1),
                        '`+billingAddress.split('@')[1]+`', 
                        (SELECT customer_id FROM customers.customers WHERE customer_name = '`+cuN+`' LIMIT 1), 
                        (SELECT address_type_id FROM organization.address_type WHERE address_type_string = 'Billing'), 1
                      )
                    END IF;
                  END $$; `
                }
          
                query = query + `CALL sales.create_co_ot(CAST('`+cuN+`' AS VARCHAR), CAST('`+pO+`' AS VARCHAR), CAST('`+billingAddress+`' AS VARCHAR), CAST('`+shippingAddress+`' AS VARCHAR), 
                CAST(`+pr+` AS MONEY), CAST('`+salesRep+`' AS VARCHAR), CAST('`+sN+`' AS VARCHAR), CAST('`+jobType+`' AS VARCHAR), CAST('`+sku+`' AS VARCHAR), CAST(`+qty+` AS SMALLINT), CAST('`+warehouse+`' AS VARCHAR), 
                CAST('`+cuNotes+`' AS VARCHAR), CAST('`+currencyType+`' AS VARCHAR), CAST('`+contractName+`' AS VARCHAR))`
                console.log(query)
          
                db.query(query, (err1,data1) => {
                  console.log(err1)
                  if (err1){
                    res.json({
                      success: false,
                      msg: "An error occurred while executing the customer order + order ticket creation for the current item with SN " + sN + " - " + err1,
                    })
                  } else {
                    let ActionTracker = new Atrack();
          
                    let actionID = ActionTracker.trackAction(
                      "Created customer order for SN " + sN + " in PO# " + pO,
                      query,
                      "sales.customer_orders",
                      req.session.employeeID,
                      req.session.permissions
                    );
          
                    actionID = ActionTracker.trackAction(
                      "Created order ticket for SN " + sN + " in PO# " + pO,
                      query,
                      "sales.order_tickets",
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
        }
    })
  }

  getCustomerForContract(app,db){
    app.post("/getCustomerForContract", (req,res) => {
      let contractName = req.body.contractName

      let query = `SELECT row_to_json(cus) AS customer FROM (SELECT customer_name as name FROM customers.customers 
      WHERE customer_id = (SELECT customer_id FROM customers.bids_and_contracts WHERE contract_name = '`+contractName+`')) cus`
      console.log(query)
      db.query(query, (err, data) => {
        if (err) {
          res.json({
            success: false,
            msg: "An error occurred while querying the customer for the selected contract - " + err,
          })
        } else {
          console.log(data.rows[0])
          res.json({
            success: true,
            customer: data.rows[0].customer.name,
          })
        }
      })
    })
  }

  getSalesReps(app,db){
    app.get("/getSalesReps", (req,res) => {
      let query = `SELECT json_agg(sRs) AS "salesReps" FROM (SELECT CONCAT (first_name, ' ', last_name) AS "name" FROM organization.employees 
      WHERE department_id = (SELECT department_id FROM organization.departments WHERE department_name = 'Sales and Service Performance')) sRs`

      db.query(query, (err,data) => {
        if (err) {
          res.json({
            success: false,
            msg: "An error occurred while querying the sales reps - " + err,
          })
        } else {
          res.json({
            success: true,
            salesReps: data.rows[0].salesReps,
          })
        }
      })
    })
  }

  getShippingAddressesForCustomer(app,db){
    app.post("/getShippingAddressesForCustomer", (req, res) => {
      let customerName = req.body.customerName

      let query = `SELECT json_agg(addrs) AS "shippingAddresses" FROM (SELECT address_id AS id, CONCAT(street_1,'@',postal_code) AS "name" FROM organization.addresses 
      WHERE address_status_id = 1 AND address_type_id = (SELECT address_type_id FROM organization.address_type WHERE address_type_string = 'Shipping')`+
      (customerName === ""?(""):(` AND (entity_id = (SELECT customer_id FROM customers.customers WHERE customer_name = '`+customerName+`') OR suite ILIKE '%`+customerName+`%')`))
      +`) addrs`

      db.query(query, (err,data) => {
        if (err) {
          res.json({
            success: false,
            msg: "An error occurred while querying the customer's shipping addresses - " + err,
          })
        } else {
          res.json({
            success: true,
            shippingAddresses: data.rows[0].shippingAddresses,
          })
        }
      })
    })
  }

  getBillingAddressesForCustomer(app,db){
    app.post("/getBillingAddressesForCustomer", (req, res) => {
      let customerName = req.body.customerName.replace("Verizon Nokia","Verizon Services Corp.")

      let query = `SELECT json_agg(addrs) AS "billingAddresses" FROM (SELECT address_id AS id, CONCAT(street_1,'@',postal_code) AS "name" FROM organization.addresses 
      WHERE address_status_id = 1 AND address_type_id = (SELECT address_type_id FROM organization.address_type WHERE address_type_string = 'Billing')`+
      (customerName === ""?(""):(` AND (entity_id = (SELECT customer_id FROM customers.customers WHERE customer_name = '`+customerName+`') OR suite ILIKE '%`+customerName+`%')`))
      +`) addrs`
      db.query(query, (err,data) => {
        if (err) {
          res.json({
            success: false,
            msg: "An error occurred while querying the customer's billing addresses - " + err,
          })
        } else {
          res.json({
            success: true,
            billingAddresses: data.rows[0].billingAddresses,
          })
        }
      })
    })
  }

  getCustomerOrderStatuses(app, db) {
    app.get("/getCustomerOrderStatuses", (req, res) => {
      db.query(
        "SELECT json_agg(stat) as statuses FROM (SELECT status_id as id, name FROM sales.customer_order_statuses) stat",
        (err, data) => {
          if (err) {
            res.json({
              msg:
                "An error occurred while querying the customer order statuses: " +
                err,
            });
          } else if (data.rowCount > 0) {
            res.json({ success: true, statuses: data.rows[0].statuses });
          } else {
            res.json({
              success: false,
              msg: "No Customer Order Statuses found.",
            });
          }
        }
      );
    });
  }

  getCustomerOrders(app, db) {
    app.post("/getCustomerOrders", (req, res) => {
      let pageIndex = 0;
      if (!isNaN(req.body.pageIndex)) {
        pageIndex = req.body.pageIndex;
      }
      let pageSize = 10;
      if (!isNaN(req.body.pageSize)) {
        pageSize = req.body.pageSize;
      }
      let POFilter = "";
      if (req.body.POFilter) {
        POFilter = req.body.POFilter;
      }
      let ContractFilter = "";
      if (req.body.ContractFilter!=="") {
        ContractFilter = req.body.ContractFilter;
      }
      let CustomerFilter = "";
      if (req.body.CustomerFilter!=="") {
        CustomerFilter = req.body.CustomerFilter;
      }

      let query = `SELECT (SELECT COUNT(*) FROM sales.customer_orders co
                    LEFT JOIN customers.bids_and_contracts bc ON bc.contract_id = co.contract_id 
                    WHERE co.status_id IN (SELECT status_id FROM sales.customer_order_statuses WHERE name IN ('New','Open','Processed')) 
                    AND co.purchase_order ILIKE '%`+POFilter+`%' 
                    AND bc.contract_id IN (SELECT contract_id FROM customers.bids_and_contracts WHERE contract_name ILIKE '%`+ContractFilter+`%' 
                    AND customer_id IN (SELECT customer_id FROM customers.customers WHERE customer_name ILIKE '%`+CustomerFilter+`%' ) )
                      ) AS total, 
                  json_agg(custOrds) AS "customerOrders" FROM (
                    SELECT 
                      (SELECT row_to_json(sa) FROM (SELECT address_id AS id, CONCAT(street_1, '@', postal_code) AS "name" FROM organization.addresses 
                                      WHERE address_id = co.shipping_address_id) sa) AS "shippingAddress",
                      (SELECT row_to_json(ba) FROM (SELECT address_id AS id, CONCAT(street_1, '@', postal_code) AS "name" FROM organization.addresses 
                                      WHERE address_id = co.billing_address_id) ba) AS "billingAddress",
                      co.total_price AS "totalPrice", 

                      (SELECT TO_CHAR(ot1.shipping_date + INTERVAL '1 day' * max(coalesce(bc.warranty_period, 0)), 'yyyy-mm-dd') FROM sales.order_tickets ot1 
                      JOIN sales.customer_orders co1 ON co1.customer_order_id = ot1.customer_order_id 
                      JOIN customers.bids_and_contracts bc1 ON bc1.contract_id = co1.contract_id 
                      WHERE co1.notes ILIKE '%WARRANTY%' 
                      AND co1.notes ILIKE ot.serial_number AND co1.contract_id = co.contract_id
                      GROUP BY co1.order_date, ot1.shipping_date
                      ORDER BY co1.order_date ASC LIMIT 1 ) AS "warrantyExpiryDate", 
                      
                      (SELECT json_agg(skus) AS skus FROM (SELECT stock_keeping_unit AS name FROM products_and_inventory.products WHERE product_id IN 
                        (SELECT target_product_id FROM revenue_generation.work_orders WHERE customer_order_id = co.customer_order_id)) skus), 
                        
                      (SELECT row_to_json(cur) FROM (SELECT currency_type_id AS id, currency_name AS name FROM purchasing.currency_type 
                                      WHERE currency_type_id = co.currency_type_id) cur) AS currency, 
                      (SELECT row_to_json(cus) FROM (SELECT customer_id AS id, customer_name AS name FROM customers.customers 
                                      WHERE customer_id = (SELECT customer_id FROM customers.bids_and_contracts WHERE contract_id = co.contract_id) ) cus) AS customer,
                      TO_CHAR(co.order_date, 'yyyy-mm-dd') AS "orderDate", 
                      co.purchase_order AS "purchaseOrder", co.notes AS notes, co.customer_order_id AS id, 
                      (SELECT row_to_json(bc) FROM (SELECT contract_id AS id, contract_name AS name FROM customers.bids_and_contracts 
                                      WHERE contract_id = co.contract_id) bc) AS contract,
                      (SELECT row_to_json(cos) FROM (SELECT status_id AS id, name AS name FROM sales.customer_order_statuses 
                                      WHERE status_id = co.status_id) cos) AS status,
                      (SELECT row_to_json(emp) FROM (SELECT employee_id AS id, CONCAT(first_name, ' ', last_name) AS name FROM organization.employees 
                                      WHERE employee_id = co.sales_rep_id) emp) AS "salesRep" 
                      FROM sales.customer_orders co 
                    LEFT JOIN sales.order_tickets ot ON ot.customer_order_id = co.customer_order_id 
                    LEFT JOIN customers.bids_and_contracts bc ON bc.contract_id = co.contract_id 
                    WHERE co.status_id IN (SELECT status_id FROM sales.customer_order_statuses WHERE name IN ('New','Open','Processed')) 
                    AND co.purchase_order ILIKE '%`+POFilter+`%' 
                    AND bc.contract_id IN (SELECT contract_id FROM customers.bids_and_contracts WHERE contract_name ILIKE '%`+ContractFilter+`%' 
                    AND customer_id IN (SELECT customer_id FROM customers.customers WHERE customer_name ILIKE '%`+CustomerFilter+`%' ) )
                    GROUP BY co.order_date, bc.customer_id, co.customer_order_id, ot.serial_number  
                    LIMIT `+pageSize+` OFFSET `+pageSize*pageIndex+`
                  ) custOrds`
      console.log(query)
      
      db.query(query, (err,data) => {
        if (err){
          res.json({
            success: false,
            msg: "An error occurred while querying the customer orders  - " + err,
          })
        } else {
          res.json({
            success: true,
            orders: data.rows[0].customerOrders,
            total: data.rows[0].total,
          })
        }
      })
    });
  }

  getWorkOrders(app,db){
    app.post("/getWorkOrders", (req,res) => {

      let pageIndex = 0;
      if (!isNaN(req.body.pageIndex)) {
        pageIndex = req.body.pageIndex;
      }
      let pageSize = 10;
      if (!isNaN(req.body.pageSize)) {
        pageSize = req.body.pageSize;
      }

      let cOID = req.body.cOID?req.body.cOID:-1

      let selectQuery = 
      `SELECT (SELECT COUNT(*) FROM revenue_generation.work_orders WHERE customer_order_id = `+cOID+`) 
      AS total, json_agg(wOS) AS "workOrders" FROM (
        SELECT 
        wo.work_order_id AS id, wo.serial_number AS "sN", 
        (SELECT row_to_json(wh) FROM (SELECT wh_id AS id, wh_name AS name FROM products_and_inventory.warehouses WHERE wh_id = 
                        (SELECT warehouse_id FROM sales.order_tickets WHERE work_order_id = wo.work_order_id)) wh) AS "warehouse", 
        (SELECT row_to_json(cS) FROM (SELECT stage_id AS id, stage_name AS name FROM revenue_generation.unit_action_routing_stages WHERE stage_id = wo.current_stage_id) cS) AS "currentStage", 
        (SELECT row_to_json(lTB) FROM (SELECT CONCAT(first_name, ' ', last_name) AS name FROM organization.employees WHERE employee_id = wo.last_touched_by) lTB) AS "lastTouchedBy", 
        wo.notes AS "wONotes", TO_CHAR(creation_date, 'yyyy-mm-dd') AS "creationDate", wo.work_order_name AS "workOrderName", TO_CHAR(expected_completion_date, 'yyyy-mm-dd') AS "expectedCompletionDate",  

        (SELECT TO_CHAR(ot1.shipping_date + INTERVAL '1 day' * max(coalesce(bc.warranty_period, 0)), 'yyyy-mm-dd') FROM sales.order_tickets ot1 
        JOIN sales.customer_orders co1 ON co1.customer_order_id = ot1.customer_order_id 
        JOIN customers.bids_and_contracts bc1 ON bc1.contract_id = co1.contract_id 
        WHERE co1.notes ILIKE '%WARRANTY%' 
        AND co1.notes ILIKE ot.serial_number AND co1.contract_id = co.contract_id
        GROUP BY co1.order_date, ot1.shipping_date 
        ORDER BY co1.order_date ASC LIMIT 1 ) AS "warrantyExpiryDate",

        (SELECT row_to_json(rT) FROM (SELECT route_id AS id, route_name AS name FROM revenue_generation.unit_action_route_names  
                        WHERE route_id = wo.route_id) rT) AS "route", 
        (SELECT row_to_json(lTB) FROM (SELECT CONCAT(first_name, ' ', last_name) AS name FROM organization.employees
                        WHERE employee_id = wo.last_touched_by) lTB) AS "lastTouchedBy",
        (SELECT row_to_json(stge) FROM (SELECT stage_id AS id, stage_name AS name FROM revenue_generation.unit_action_routing_stages 
                        WHERE stage_id = wo.current_stage_id) stge) AS "stage",

        priority AS "priority", ot.quantity AS quantity, TO_CHAR(ot.shipping_date, 'yyyy-mm-dd') AS "shippingDate", ot.price AS price, 
        (SELECT row_to_json(jT) FROM (SELECT job_type_id AS id, job_type AS name FROM customers.job_types WHERE job_type_id = wo.job_type_id) jT) AS "jobType", 
        (SELECT row_to_json(pr) FROM (SELECT product_id AS id, stock_keeping_unit AS name FROM products_and_inventory.products WHERE product_id = wo.target_product_id) pr) AS "targetProduct", 
        (SELECT row_to_json(wSt) FROM (SELECT status_id AS id, name AS name FROM revenue_generation.work_order_statuses WHERE status_id = wo.status_id) wSt) AS "wOStatus"
        FROM sales.order_tickets ot  
        LEFT JOIN revenue_generation.work_orders wo ON ot.work_order_id = wo.work_order_id
        LEFT JOIN sales.customer_orders co ON co.customer_order_id = `+cOID+`
        LEFT JOIN customers.bids_and_contracts bc ON bc.contract_id = co.contract_id
        WHERE wo.customer_order_id = `+cOID+`
        GROUP BY wo.work_order_id, wo.serial_number, ot.serial_number, co.contract_id, ot.quantity, ot.shipping_date, ot.price 
        LIMIT `+pageSize+` OFFSET `+pageIndex*pageSize+`
      ) wOS`

      console.log(selectQuery)
      db.query(selectQuery, (err,data) => {
        if (err){
          res.json({
            success: false,
            msg: "An error occurred while querying the work orders for the selected customer order - " + err,
          })
        } else {
          res.json({
            success: true,
            total: data.rows[0].total,
            workOrders: data.rows[0].workOrders,
          })
        }
      })
    })
  }

  getUnitActionRoutingStages(app,db){
    app.get("/getUnitActionRoutingStages", (req,res) => {
      let selectQuery = `SELECT json_agg(rS) AS "routingStages" FROM (SELECT stage_id AS id, stage_name AS name FROM revenue_generation.unit_action_routing_stages) rS`

      db.query(selectQuery, (err,data) => {
        if (err){
          res.json({
            success: false,
            msg: "An error occurred while querying the unit action routing stages - " + err,
          })
        } else {
          res.json({
            success: true,
            routingStages: data.rows[0].routingStages,
          })
        }
      })
    })
  }
  
  saveCustomerOrder(app,db){
    app.post("/saveCustomerOrder", (req,res) => {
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
                )
              ) {
                let status = req.body.status?req.body.status:""
                let pO = req.body.pO?req.body.pO:""
                let pOOriginal = req.body.pOOriginal?req.body.pOOriginal:""
                let currencyTypeName = req.body.currencyTypeName?req.body.currencyTypeName:""
                let billingAddressID = req.body.billingAddressID?req.body.billingAddressID:-1
                let shippingAddressID = req.body.shippingAddressID?req.body.shippingAddressID:-1
                let shippingAddressIDOriginal = req.body.shippingAddressIDOriginal?req.body.shippingAddressIDOriginal:-1
                let notes = req.body.notes?req.body.notes:""
                let cOID = req.body.cOID?req.body.cOID:-1
                let customer = req.body.customer?req.body.customer:""
                let customerOriginal = req.body.customerOriginal?req.body.customerOriginal:""
                let shippingAddress = req.body.shippingAddress?req.body.shippingAddress:""

                let updateQuery = `UPDATE sales.customer_orders SET 
                billing_address_id = `+SqlString.escape(billingAddressID)+`, 
                shipping_address_id = `+SqlString.escape(shippingAddressID)+`, 
                customer_id = (SELECT customer_id FROM customers.customers WHERE customer_name = '`+customer+`'), 
                currency_type_id = (SELECT currency_type_id FROM purchasing.currency_type WHERE currency_name = '`+currencyTypeName+`'), 
                purchase_order = '`+pO+`', notes = '`+notes+`', 
                status_id = (SELECT status_id FROM sales.customer_order_statuses WHERE name = '`+status+`') 
                WHERE customer_order_id = ` + SqlString.escape(cOID) + `;
                `

                //For a verizon Nokia order, if the shipping addresses changes to another warehouse, make the required changes to warehouse and work order prefix
                if (customer.toUpperCase() === "VERIZON NOKIA" && shippingAddressID !== shippingAddressIDOriginal) {
                  if (shippingAddress.toUpperCase().includes("ALBURTIS")){
                    updateQuery += `UPDATE revenue_generation.work_orders SET work_order_name = REPLACE(work_order_name, SPLIT_PART(work_order_name, '-', 0), 'VZWN-ALB-') WHERE customer_order_id = ` + SqlString.escape(cOID) + `;
                    UPDATE sales.order_tickets SET work_order_name = REPLACE(work_order_name, SPLIT_PART(work_order_name, '-', 0), 'VZWN-ALB-') WHERE customer_id = ` + SqlString.escape(cOID) + `;
                    `
                  } else if (shippingAddress.toUpperCase().includes("RIALTO")){
                    updateQuery += `UPDATE revenue_generation.work_orders SET work_order_name = REPLACE(work_order_name, SPLIT_PART(work_order_name, '-', 0), 'VZWN-RIA-') WHERE customer_order_id = ` + SqlString.escape(cOID) + `;
                    UPDATE sales.order_tickets SET work_order_name = REPLACE(work_order_name, SPLIT_PART(work_order_name, '-', 0), 'VZWN-RIA-') WHERE customer_id = ` + SqlString.escape(cOID) + `;
                    `
                  } else if (shippingAddress.toUpperCase().includes("STOCKYARD")){
                    updateQuery += `UPDATE revenue_generation.work_orders SET work_order_name = REPLACE(work_order_name, SPLIT_PART(work_order_name, '-', 0), 'VZWN-SKY-') WHERE customer_order_id = ` + SqlString.escape(cOID) + `;
                    UPDATE sales.order_tickets SET work_order_name = REPLACE(work_order_name, SPLIT_PART(work_order_name, '-', 0), 'VZWN-SKY-') WHERE customer_id = ` + SqlString.escape(cOID) + `;
                    `
                  }
                }

                //If the PO is updated, update the notes as well
                if (pO !== pOOriginal) {
                  updateQuery += `UPDATE sales.customer_orders SET notes = REPLACE(notes, '`+pOOriginal+`', '`+pO+`') WHERE customer_order_id = ` + SqlString.escape(cOID) + `;
                  UPDATE revenue_generation.work_orders SET notes = REPLACE(notes, '`+pOOriginal+`', '`+pO+`') WHERE customer_order_id = ` + SqlString.escape(cOID) + `;
                  `
                }

                //If the customer is updated, update the prefix of the associated work order #'s
                if (customer !== customerOriginal) {
                  updateQuery += `UPDATE sales.order_tickets SET work_order_name = 
                  CONCAT((SELECT customer_order_prefix FROM customers.customers WHERE customer_name = '`+customer+`'), '-', regexp_replace(work_order_name, '\D','','g') ) WHERE customer_order_id = ` + SqlString.escape(cOID) + `;
                  `
                  if (customer.toUpperCase() === "VERIZON NOKIA" && shippingAddress.toUpperCase().includes("ALBURTIS")){
                    updateQuery += `UPDATE revenue_generation.work_orders SET work_order_name = REPLACE(work_order_name, SPLIT_PART(work_order_name, '-', 0), 'VZWN-ALB-') WHERE customer_order_id = ` + SqlString.escape(cOID) + `;
                    UPDATE sales.order_tickets SET work_order_name = REPLACE(work_order_name, SPLIT_PART(work_order_name, '-', 0), 'VZWN-ALB-') WHERE customer_id = ` + SqlString.escape(cOID) + `;
                    `
                  } else if (customer.toUpperCase() === "VERIZON NOKIA" && shippingAddress.toUpperCase().includes("RIALTO")){
                    updateQuery += `UPDATE revenue_generation.work_orders SET work_order_name = REPLACE(work_order_name, SPLIT_PART(work_order_name, '-', 0), 'VZWN-RIA-') WHERE customer_order_id = ` + SqlString.escape(cOID) + `;
                    UPDATE sales.order_tickets SET work_order_name = REPLACE(work_order_name, SPLIT_PART(work_order_name, '-', 0), 'VZWN-RIA-') WHERE customer_id = ` + SqlString.escape(cOID) + `;
                    `
                  } else if (customer.toUpperCase() === "VERIZON NOKIA" && shippingAddress.toUpperCase().includes("STOCKYARD")){
                    updateQuery += `UPDATE revenue_generation.work_orders SET work_order_name = REPLACE(work_order_name, SPLIT_PART(work_order_name, '-', 0), 'VZWN-SKY-') WHERE customer_order_id = ` + SqlString.escape(cOID) + `;
                    UPDATE sales.order_tickets SET work_order_name = REPLACE(work_order_name, SPLIT_PART(work_order_name, '-', 0), 'VZWN-SKY-') WHERE customer_id = ` + SqlString.escape(cOID) + `;
                    `
                  }
                }

                console.log(updateQuery)

                db.query(updateQuery, (err,data) => {
                  if (err){
                    res.json({
                      success: false,
                      msg: "An error occurred while updating the customer order - " + err,
                    })
                  } else {
                    let ActionTracker = new Atrack()
                    ActionTracker.trackAction(
                      "Updated selected customer order.",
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
      }
    )
  }
  
  getAllShippingAddresses(app, db) {
    app.get("/getAllShippingAddresses", (req, res) => {
      db.query(
        `SELECT json_agg(sAs) AS "shippingAddresses" FROM (SELECT 
          address_id AS id, 
          CONCAT(suite, ' ', street_1, ' ', street_2, ' ', city, ' ', state_province, ' ', country, ' ', postal_code) as name, 
          suite AS suite, 
          street_1 AS "street1", 
          street_2 AS "street2", 
          city AS city,
          state_province AS "stateProvince", 
          country AS country, 
          postal_code AS "postalCode" 
        FROM organization.addresses WHERE address_status_id = 1 AND address_type_id = (SELECT address_type_id FROM organization.address_type WHERE address_type_string = 'Shipping') ORDER BY suite, city) sAs`,
        (err, data) => {
          if (err) {
            res.json({
              msg:
                "An error occurred while querying all of the shipping addresses: " +
                err,
            });
          } else if (data.rowCount > 0) {
            res.json({ success: true, shippingAddresses: data.rows[0].shippingAddresses });
          } else {
            res.json({
              success: false,
              msg: "No shipping addresses found.",
            });
          }
        }
      );
    });
  }
  
  getAllBillingAddresses(app, db) {
    app.get("/getAllBillingAddresses", (req, res) => {
      db.query(
        `SELECT json_agg(sAs) AS "billingAddresses" FROM (SELECT 
          address_id AS id, 
          CONCAT(suite, ' ', street_1, ' ', street_2, ' ', city, ' ', state_province, ' ', country, ' ', postal_code) as name, 
          suite AS suite, 
          street_1 AS "street1", 
          street_2 AS "street2", 
          city AS city,
          state_province AS "stateProvince", 
          country AS country, 
          postal_code AS "postalCode" 
        FROM organization.addresses WHERE address_type_id = (SELECT address_type_id FROM organization.address_type WHERE address_type_string = 'Billing') ORDER BY suite, city) sAs`,
        (err, data) => {
          if (err) {
            res.json({
              msg:
                "An error occurred while querying all of the billing addresses: " +
                err,
            });
          } else if (data.rowCount > 0) {
            res.json({ success: true, billingAddresses: data.rows[0].billingAddresses });
          } else {
            res.json({
              success: false,
              msg: "No billing addresses found.",
            });
          }
        }
      );
    });
  }

  saveWorkOrder(app,db){
    app.post("/saveWorkOrder", (req,res) => {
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
                )
              ) {
                let wOID = req.body.wOID
                let pOOriginal = req.body.pOOriginal
                let sN = req.body.sN?req.body.sN:""
                let sNOriginal = req.body.sNOriginal?req.body.sNOriginal:""
                let price = req.body.price?req.body.price:""
                let priceOriginal = req.body.priceOriginal?req.body.priceOriginal:""
                let sku = req.body.sku?req.body.sku:""
                let currentStage = req.body.currentStage?req.body.currentStage:""
                let expectedCompletionDate = req.body.expectedCompletionDate?req.body.expectedCompletionDate:"2037-12-31"
                let priority = req.body.priority?req.body.priority:0
                let jobType = req.body.jobType?req.body.jobType:""
                let jobTypeOriginal = req.body.jobTypeOriginal?req.body.jobTypeOriginal:""
                let warehouseName = req.body.warehouseName?req.body.warehouseName:""
                let routeName = req.body.routeName?req.body.routeName:""



                let updateQuery = ` UPDATE sales.order_tickets 
                SET serial_number = '`+sN+`', part_number = '`+sku+`', warehouse_id = (SELECT wh_id FROM products_and_inventory.warehouses WHERE wh_name = '`+warehouseName+`'), 
                price = (SELECT price FROM customers.prices WHERE product_revision_id IN (SELECT revision_id FROM products_and_inventory.product_revisions 
                  WHERE product_id = (SELECT product_id FROM products_and_inventory.products WHERE stock_keeping_unit = '`+sku+`' LIMIT 1)) LIMIT 1)
                WHERE work_order_id = ` + SqlString.escape(wOID) + `; 
                UPDATE sales.order_ticket_serials SET serial_number = '`+sN+`' 
                WHERE order_ticket_id = (SELECT order_ticket_id FROM sales.order_tickets WHERE work_order_id = `+SqlString.escape(wOID)+`);
                UPDATE revenue_generation.work_orders SET serial_number = '`+sN+`', 
                current_stage_id = (SELECT stage_id FROM revenue_generation.unit_action_routing_stages WHERE stage_name = '`+currentStage+`'), 
                expected_completion_date = '`+expectedCompletionDate+`', priority = `+SqlString.escape(priority)+`, 
                job_type_id = (SELECT job_type_id FROM customers.job_types WHERE job_type = '`+jobType+`'), 
                target_product_id = (SELECT product_id FROM products_and_inventory.products WHERE stock_keeping_unit = '`+sku+`' LIMIT 1), 
                route_id = (SELECT route_id FROM revenue_generation.unit_action_route_names WHERE route_name = '`+routeName.split(" (")[0]+`')
                WHERE work_order_id = ` + SqlString.escape(wOID)+ `;
                `

                if (sN !== sNOriginal) {
                  updateQuery += `UPDATE sales.customer_orders SET notes = REPLACE(notes,'`+sNOriginal+`','`+sN+`') WHERE notes ILIKE '%`+pOOriginal+`%' AND notes ILIKE '%`+sNOriginal+`%' 
                  AND status_id IN (SELECT status_id FROM sales.customer_order_statuses WHERE name NOT IN ('Cancelled', 'Closed', 'Shipped', 'Drop Shipped'));
                  UPDATE revenue_generation.work_orders SET notes = REPLACE(notes,'`+sNOriginal+`','`+sN+`') WHERE notes ILIKE '%`+pOOriginal+`%' AND notes ILIKE '%`+sNOriginal+`%' 
                  AND status_id IN (SELECT status_id FROM sales.customer_order_statuses WHERE name NOT IN ('Cancelled', 'Finalized'));
                  `
                }

                if (jobType !== jobTypeOriginal) {
                  updateQuery += `UPDATE sales.customer_orders SET notes = REPLACE(notes,UPPER('`+jobTypeOriginal+`'),UPPER('`+jobType+`')) WHERE notes ILIKE '%`+pOOriginal+`%' AND notes ILIKE '%`+sN+`%' 
                  AND status_id IN (SELECT status_id FROM sales.customer_order_statuses WHERE name NOT IN ('Cancelled', 'Closed', 'Shipped', 'Drop Shipped'));
                  UPDATE revenue_generation.work_orders SET notes = REPLACE(notes,UPPER('`+jobTypeOriginal+`'),UPPER('`+jobType+`')) WHERE notes ILIKE '%`+pOOriginal+`%' AND notes ILIKE '%`+sN+`%' 
                  AND status_id IN (SELECT status_id FROM sales.customer_order_statuses WHERE name NOT IN ('Cancelled', 'Finalized'));
                  `
                }

                if (price !== priceOriginal) {
                  updateQuery += `UPDATE sales.customer_orders SET total_price = total_price + (SELECT price FROM customers.prices WHERE product_revision_id IN (SELECT revision_id FROM products_and_inventory.product_revisions 
                    WHERE product_id = (SELECT product_id FROM products_and_inventory.products WHERE stock_keeping_unit = '`+sku+`' LIMIT 1)) LIMIT 1) - '`+priceOriginal+`' 
                  WHERE notes ILIKE '%`+pOOriginal+`%' AND notes ILIKE '%`+sN+`%' 
                  AND status_id IN (SELECT status_id FROM sales.customer_order_statuses WHERE name NOT IN ('Cancelled', 'Closed', 'Shipped', 'Drop Shipped'));`
                }

                console.log(updateQuery)

                db.query(updateQuery, (err,data) => {
                  if (err){
                    res.json({
                      success: false,
                      msg: "An error occurred while updating the work order - " + err,
                    })
                  } else {
                    let ActionTracker = new Atrack()
                    ActionTracker.trackAction(
                      "Updated selected work order.",
                      updateQuery,
                      "revenue_generation.work_orders",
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
        }
      }
    )
  }

}

module.exports = OrderRouter;