/**
 * Validation helpers ported 1:1 from the legacy `app/config/data.validate.js`
 * so server-side business rules stay identical to the old Express app.
 */

export type ValidationResult = { isValid: boolean; message?: string };

export function isEmpty(value: unknown): ValidationResult {
  return {
    isValid: value === null || value === "",
    message: "Field cannot be empty.",
  };
}

export function isValidGitLink(gitLink: string): ValidationResult {
  return {
    isValid: /^https:\/\/github\.com\/[a-zA-Z0-9_.-]+\/[a-zA-Z0-9_.-]+$/i.test(gitLink),
    message: "Invalid Git Link",
  };
}

export function isValidPhoneNumber(phoneNumber: string): ValidationResult {
  if (phoneNumber === null || phoneNumber === "") return { isValid: true };
  return {
    isValid: /^(\(?\d{2,4}\)?[\s-]?)?\d{6,8}$/.test(phoneNumber),
    message: "Invalid Phone Number",
  };
}

export function isValidMobileNumber(mobileNumber: string): ValidationResult {
  return {
    isValid: /^\+91[6-9]\d{9}$|^\+91\s?[6-9]\d{9}$|^[6-9]\d{9}$/.test(mobileNumber),
    message: "Invalid Mobile Number",
  };
}

export function isValidEmail(email: string): ValidationResult {
  return {
    isValid: /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email),
    message: "Invalid Email",
  };
}

/** Min 8 chars, at least one upper, one lower, one digit, one special. */
export function isValidPassword(password: string): ValidationResult {
  return {
    isValid:
      /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/.test(password),
    message:
      "Password must be 8+ chars with upper, lower, number and special character.",
  };
}

export function isValidAadhar(aadhar: string): ValidationResult {
  return { isValid: /^\d{12}$/.test(aadhar), message: "Invalid Aadhar Number" };
}

export function isValidName(name: string): ValidationResult {
  return {
    isValid: /^[a-zA-Z\s]*$/.test(name),
    message: "Name must contain only alphabets",
  };
}

export function acceptOnlyCapitalLetters(value: string): ValidationResult {
  return {
    isValid: /^[A-Z]*$/.test(value),
    message: "Invalid Code. It must contain only CAPITAL letters.",
  };
}

export function isValidAddress(address: string): ValidationResult {
  return {
    isValid: !address || address.length <= 2000,
    message: "Address cannot be empty and should not exceed 2000 characters",
  };
}

export function isValidWebsite(website: string): ValidationResult {
  if (website === null || website === "") return { isValid: true };
  return {
    isValid: /^(https?:\/\/)?([\w-]+\.)+[\w-]{2,}(\/\S*)?$/.test(website),
    message: "Invalid Website",
  };
}
