"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getParamId = void 0;
const getParamId = (param) => Array.isArray(param) ? param[0] : param;
exports.getParamId = getParamId;
