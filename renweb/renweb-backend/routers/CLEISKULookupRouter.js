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

var dbIConectiv = new pgsql({
  host: process.env.DBIP,
  port: process.env.DBPORT,
  user: process.env.DBUSER,
  password: process.env.DBPASS,
  database: process.env.ICONECTIVSCHEMA,
});

class CLEISKULookupRouter {
    constructor(app, db) {
        this.getPartInfoWithoutCLEI(app,db);
        this.getPartInfoWithCLEI(app,db);
        dbHouse = new pgsql({
            host: process.env.DBIP,
            port: process.env.DBPORT,
            user: process.env.DBUSER,
            password: process.env.DBPASS,
            database: process.env.HISTORYSCHEMA,
        });
        dbIConectiv = new pgsql({
            host: process.env.DBIP,
            port: process.env.DBPORT,
            user: process.env.DBUSER,
            password: process.env.DBPASS,
            database: process.env.ICONECTIVSCHEMA,
        });
    }

    getPartInfoWithCLEI(app,db){
        app.post("/getPartInfoWithCLEI", (req,res) => {

            let cleis = req.body.cleis?req.body.cleis:[]
            let oem = req.body.oem?req.body.oem:""
            let platform = req.body.platform?req.body.platform:""

            let cleiQuery = `SELECT cleicode, productid FROM public.clei_inventory_master WHERE cleicode IN (`

            let cleiParams = ``;
            cleis.forEach(clei => {
                cleiParams = cleiParams + `'` + clei + `', `
            });

            cleiQuery += cleiParams.slice(0,-2) + `)`

            console.log(cleiQuery)

            dbIConectiv.query(cleiQuery, (err,data) => {
                if (err){
                    res.json({
                        success: false,
                        msg: "An error occurred while querying the clei details - " + err,
                    })
                } else if (data.rows.length === 0) {
                    res.json({
                        success: false,
                        msg: "The uploaded CLEIs do not exist in the database",
                    })
                }
                else {
                    let productCLEIs = data.rows

                    let query = `SELECT pr.stock_keeping_unit AS "sku", pr.product_id, om.company_name AS "companyName", pl.platform_description AS "platformDescription" 
                    FROM products_and_inventory.products pr 
                    LEFT JOIN products_and_inventory.original_manufactures om ON om.oem_id = pr.oem_id 
                    LEFT JOIN products_and_inventory.platforms pl ON pl.platform_id = pr.platform_id 
                    WHERE pr.product_id IN (`

                    productCLEIs.forEach(clei => {
                        query += clei.productid.toString() + `, `
                    })

                    query = query.slice(0,-2) + `) AND `

                    if (oem !== ""){
                        query = query + `pr.oem_id = (SELECT oem_id FROM products_and_inventory.original_manufactures WHERE company_name = '`+oem+`') AND `
                    }
                    
                    if (platform !== ""){
                        query = query + `pr.platform_id = (SELECT platform_id FROM products_and_inventory.platforms WHERE platform_description = '`+platform+`') AND `
                    }

                    query = query.slice(0,-5)

                    console.log(query)

                    db.query(query, (err1,data1) => {
                        if (err1){
                            res.json({
                                success: false,
                                msg: "An error occurred while querying the part details - " + err,
                            })
                        } else if (data1.rows.length === 0) {
                            res.json({
                                success: false,
                                msg: "The uploaded CLEIs do not have associated SKUs that exist in the database",
                            })
                        } else {
                            let products = data1.rows
                            console.log(products)
                            console.log(productCLEIs)
                            let fullResults = []
                            products.forEach(row => {
                                productCLEIs.forEach(r => {
                                    if (r["productid"].toString() === row["product_id"]){
                                        let clei = r["cleicode"]
                                        let sku = row["sku"]
                                        let oem = row["companyName"]
                                        let platform = row["platformDescription"]
                                        fullResults.push({clei: clei, sku: sku, oem: oem, platform: platform})
                                    }
                                })
                            })

                            res.json({
                                success: true,
                                parts: fullResults,
                            })
                        }
                    })
                }
            })
        })
    }

    getPartInfoWithoutCLEI(app,db){
        app.post("/getPartInfoWithoutCLEI", (req,res) => {

            console.log(req.body)
            let skus = req.body.skus?req.body.skus:[]
            let oem = req.body.oem?req.body.oem:""
            let platform = req.body.platform?req.body.platform:""

            let query = `SELECT pr.stock_keeping_unit AS "sku", pr.product_id, om.company_name AS "companyName", pl.platform_description AS "platformDescription" 
            FROM products_and_inventory.products pr 
            LEFT JOIN products_and_inventory.original_manufactures om ON om.oem_id = pr.oem_id 
            LEFT JOIN products_and_inventory.platforms pl ON pl.platform_id = pr.platform_id 
            WHERE `

            let skuParams = `stock_keeping_unit IN (`;
            skus.forEach(sku => {
                skuParams = skuParams + `'` + sku + `', `
            });

            if (skus.length !== 0){
                skuParams = skuParams.slice(0,-2)
                skuParams = skuParams + `) AND `
                query = query + skuParams
            }

            if (oem !== ""){
                query = query + `pr.oem_id = (SELECT oem_id FROM products_and_inventory.original_manufactures WHERE company_name = '`+oem+`') AND `
            }
            
            if (platform !== ""){
                query = query + `pr.platform_id = (SELECT platform_id FROM products_and_inventory.platforms WHERE platform_description = '`+platform+`') AND `
            }

            query = query.slice(0,-5)

            console.log(query)

            db.query(query, (err,data) => {
                if (err){
                    res.json({
                        success: false,
                        msg: "An error occurred while querying the part details - " + err,
                    })
                } else if (data.rows.length === 0) {
                    res.json({
                        success: false,
                        msg: "The uploaded search criteria do not provide any SKU results from the database",
                    })
                } else {

                    let cleiQuery = `SELECT cleicode, productid FROM public.clei_inventory_master WHERE productid IN (`

                    data.rows.map(row => row.product_id).forEach(id => {
                        cleiQuery += ` ` + id.toString() + `, `
                    });

                    cleiQuery = cleiQuery.slice(0,-2) + `)`

                    console.log(cleiQuery)

                    dbIConectiv.query(cleiQuery, (err1,data1) => {
                        if (err1)
                        {
                            res.json({
                                success: false,
                                msg: "An error occurred while querying CLEIs - " + err1,
                            })
                        } else if (data.rows.length === 0) {
                            res.json({
                                success: false,
                                msg: "The uploaded search criteria do not provide CLEIs that exist in the database",
                            })
                        }
                        else
                        {
                            console.log(data1.rows)
                            console.log(data.rows)
                            let fullResults = []
                            data1.rows.forEach(row => {
                                data.rows.forEach(r => {
                                    if (r["product_id"] === row["productid"].toString()){
                                        let clei = row["cleicode"]
                                        let sku = r["sku"]
                                        let oem = r["companyName"]
                                        let platform = r["platformDescription"]
                                        fullResults.push({clei: clei, sku: sku, oem: oem, platform: platform})
                                    }
                                })
                            })

                            res.json({
                                success: true,
                                parts: fullResults,
                            })
                        }

                    })
                }
            })
        })
    }
}
module.exports = CLEISKULookupRouter;