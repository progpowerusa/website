import { shouldPublish } from './environment.js';
export default function (config, validate = () => {}) {
  config.addPreprocessor('publishing', '*', data => {
    if (!shouldPublish(data)) return false;
    validate(data);
  });
}
