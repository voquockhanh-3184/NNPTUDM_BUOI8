var express = require("express");
var router = express.Router();
let { CreateUserValidator, validationResult } = require('../utils/validatorHandler')
let userModel = require("../schemas/users");
let userController = require('../controllers/users')
let { CheckLogin, CheckRole } = require('../utils/authHandler')
let { uploadExcel } = require('../utils/uploadHandler')
let exceljs = require('exceljs')
let path = require('path')
let fs = require('fs')
let roleModel = require("../schemas/roles");
let mailHandler = require('../utils/mailHandler');

function generateRandomPassword(length) {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*()';
  let password = '';
  for (let i = 0; i < length; i++) {
    password += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return password;
}


router.get("/", CheckLogin, CheckRole("ADMIN", "MODERATOR"), async function (req, res, next) {
  let users = await userModel
    .find({ isDeleted: false })
    .populate({
      path: 'role',
      select: 'name'
    })
  res.send(users);
});

router.get("/:id", CheckLogin, CheckRole("ADMIN"), async function (req, res, next) {
  try {
    let result = await userModel
      .find({ _id: req.params.id, isDeleted: false })
    if (result.length > 0) {
      res.send(result);
    }
    else {
      res.status(404).send({ message: "id not found" });
    }
  } catch (error) {
    res.status(404).send({ message: "id not found" });
  }
});

router.post("/", CreateUserValidator, validationResult, async function (req, res, next) {
  try {
    let newItem = await userController.CreateAnUser(
      req.body.username, req.body.password, req.body.email, req.body.role
    )
    res.send(newItem);
  } catch (err) {
    res.status(400).send({ message: err.message });
  }
});

router.put("/:id", async function (req, res, next) {
  try {
    let id = req.params.id;
    let updatedItem = await
      userModel.findByIdAndUpdate(id, req.body, { new: true });

    if (!updatedItem) return res.status(404).send({ message: "id not found" });

    let populated = await userModel
      .findById(updatedItem._id)
    res.send(populated);
  } catch (err) {
    res.status(400).send({ message: err.message });
  }
});

router.delete("/:id", async function (req, res, next) {
  try {
    let id = req.params.id;
    let updatedItem = await userModel.findByIdAndUpdate(
      id,
      { isDeleted: true },
      { new: true }
    );
    if (!updatedItem) {
      return res.status(404).send({ message: "id not found" });
    }
    res.send(updatedItem);
  } catch (err) {
    res.status(400).send({ message: err.message });
  }
});

router.post('/import', uploadExcel.single('file'), async function (req, res, next) {
  if (!req.file) {
    return res.status(400).send({ message: "File cannot be empty" })
  }
  let result = [];
  try {
    let workBook = new exceljs.Workbook();
    let filePath = path.join(__dirname, '../uploads', req.file.filename);
    await workBook.xlsx.readFile(filePath);
    let worksheet = workBook.worksheets[0];

    // Get "USER" role id
    let userRole = await roleModel.findOne({ name: { $regex: new RegExp("^user$", "i") } });
    if (!userRole) {
      if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
      return res.status(400).send({ message: "Role 'user' not found in database" });
    }

    let existingUsers = await userModel.find({});
    let getUsername = existingUsers.map(u => u.username);
    let getEmail = existingUsers.map(u => u.email);

    let promises = [];
    // Start index based on the Excel file. If we have a header we start from index 2.
    for (let index = 2; index <= worksheet.rowCount; index++) {
      let errorsRow = [];
      const element = worksheet.getRow(index);
      let username = element.getCell(1).value;
      if (username && typeof username === 'object' && username.result) {
        username = username.result;
      }
      let email = element.getCell(2).value;
      if (email && typeof email === 'object' && email.result) {
        email = email.result;
      }

      if (!username) errorsRow.push("Username is required");
      if (!email) errorsRow.push("Email is required");
      if (getUsername.includes(username)) errorsRow.push("Username already exists");
      if (getEmail.includes(email)) errorsRow.push("Email already exists");

      if (errorsRow.length > 0) {
        result.push({
          success: false,
          data: errorsRow
        })
        continue;
      }

      let password = generateRandomPassword(16);

      let newUser = await userController.CreateAnUser(username, password, email, userRole._id, null, "", "https://i.sstatic.net/l60Hf.png", true, 0);
      getUsername.push(username);
      getEmail.push(email);

      result.push({
        success: true,
        data: {
          username: username,
          email: email
        }
      });
      promises.push(
        new Promise(resolve => setTimeout(resolve, 400 * index))
          .then(() => mailHandler.sendCredentialsMail(email, username, password))
      );
    }

    if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
    await Promise.allSettled(promises);

    result = result.map((r, index) => {
      if (r.success) {
        return { [index + 1]: r.data };
      } else {
        return { [index + 1]: r.data.join(',') };
      }
    });

    res.send(result);
  } catch (error) {
    if (req.file && fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
    res.status(500).send({ message: error.message });
  }
});

module.exports = router;