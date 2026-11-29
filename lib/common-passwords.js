// Passwords that are too common to allow (checked in lowercase).
// Attackers try these first, so they are blocked even if they are long enough.
export const COMMON_PASSWORDS = new Set([
  "password", "password1", "password12", "password123", "password1234", "passw0rd", "p@ssw0rd", "p@ssword",
  "12345678", "123456789", "1234567890", "12345678910", "123123123", "11111111", "00000000", "88888888",
  "87654321", "987654321", "11223344", "12341234", "1q2w3e4r", "1q2w3e4r5t", "1qaz2wsx", "zaq12wsx",
  "qwertyui", "qwerty12", "qwerty123", "qwerty1234", "qwertyuiop", "asdfghjk", "asdfghjkl", "zxcvbnm1",
  "abcd1234", "abc12345", "abcdefgh", "aa123456", "a1234567", "iloveyou", "iloveyou1", "iloveyou2",
  "sunshine", "sunshine1", "princess", "princess1", "football", "football1", "baseball", "basketball",
  "superman", "batman123", "starwars", "trustno1", "welcome1", "welcome123", "letmein1", "letmein123",
  "admin123", "admin1234", "administrator", "changeme", "default1", "computer", "computer1", "internet",
  "whatever", "monkey123", "dragon123", "shadow123", "master123", "michael1", "jennifer", "charlie1",
  "liverpool", "chelsea1", "babygirl", "babygirl1", "lovely123", "loveyou1", "mypassword", "secret123",
  "student1", "student123", "teacher1", "school123", "university", "labfix123", "labfix2026", "pilipinas",
  "philippines", "mahalkita", "iloveu123", "imissyou", "goodluck", "freedom1", "blessed1", "jesus123",
  "godisgood", "family123", "summer2026", "winter2026", "december", "november", "september",
]);
