const materialUICore = require("@material-ui/core");
const xlsx = require("xlsx");
const xlsxJSStyle = require("xlsx-js-style");

class excel {
  constructor() {

  }

  async sendATTEmailWithUpdatedSpreadsheet (fullSheet) {
    const wb = xlsxJSStyle.utils.book_new();

    const sheet = xlsxJSStyle.utils.aoa_to_sheet(fullSheet);
    xlsxJSStyle.utils.book_append_sheet(wb, sheet, "Sheet1");
    var today = new Date();
    
    var jsonData = {
      workbook:
        "ATT-Renaissance_RMA_Request_Form " +
        today.getDate() +
        "-" +
        (today.getMonth() + 1) +
        "-" +
        today.getFullYear() +
        ".xlsx",
      sheets: [{ name: "Sheet1", data: [] }],
    };

    xlsxJSStyle.writeFile(wb, jsonData.workbook);
  }
}

module.exports = excel;