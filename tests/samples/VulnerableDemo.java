import java.sql.Statement;
import java.security.MessageDigest;

public class VulnerableDemo {
    public void runQuery(Statement stmt, String userId) throws Exception {
        String password = "SuperSecretJavaPassword123";
        stmt.executeQuery("SELECT * FROM users WHERE id = " + userId);
        MessageDigest md = MessageDigest.getInstance("MD5");
        Runtime.getRuntime().exec("cmd /c echo " + userId);
        try {
            md.update(password.getBytes());
        } catch (Exception e) {
        }
    }
}
