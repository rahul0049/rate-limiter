"use strict";

const router = require("express").Router();
const redis = require("../config/redisClient");
const createHealthController = require("../controllers/healthController");

router.get("/health", createHealthController(redis));

module.exports = router;
