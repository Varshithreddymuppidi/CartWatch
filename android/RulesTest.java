package in.cartwatch.mobile;
public class RulesTest {
 public static void main(String[] args){
    String my="https://www.myntra.com/shirts/demo/item/44302545/buy";
    assert Rules.extract("Check this "+my+"?utm_source=xyz").equals(my);
    assert Rules.extract("Buy https://amazon.in/name/dp/B123456789?tag=123").equals("https://www.amazon.in/dp/B123456789");
    assert Rules.extract("https://dl.flipkart.com/dl/name/p/itm123?pid=ABCDE&affid=user").equals("https://www.flipkart.com/dl/name/p/itm123?pid=ABCDE");
    for(String link:new String[]{"https://amzn.in/d/aX123","https://fkrt.it/ABC123","https://myntr.it/Ab123","https://dl.flipkart.com/s/Ab123"})assert Rules.extract(link).equals(link);
    for(String bad:new String[]{"javascript:alert(1)","http://amzn.in/d/123","https://www.amazon.in.evil.test/dp/B123456789","https://user@amzn.in/d/123","https://www.myntra.com/checkout","https://flipkart.com/account","https://amzn.in:88/d/ABC"})assert Rules.extract(bad).isEmpty();
    assert Rules.price("₹1,24,999.99")==12499999;
    assert Rules.price("704")==70400;
    for(String s:new String[]{"-1","0","1,3","12.555","FREE",""})assert Rules.price(s)==0;
    assert !Rules.key(my,"L Maroon").equals(Rules.key(my,"M Maroon"));
    assert Rules.key(my,"L Maroon").equals(Rules.key(my,"  l  maroon "));
    assert Rules.alert(true,false,89900,70400,75000);
    assert !Rules.alert(false,false,89900,70400,75000);
    assert !Rules.alert(true,true,89900,70400,75000);
    assert !Rules.alert(true,false,0,70400,75000);
    assert !Rules.alert(true,false,70400,70400,75000);
    assert !Rules.alert(true,false,70000,70400,75000);
    assert !Rules.alert(true,false,89900,80400,75000);
    assert Rules.discount(89900,70400).equals("21.6%");
    assert Rules.discount(70000,70400).isEmpty();
    assert Rules.discount(1000000,999999).equals("<0.1%");
    System.out.println("PASS • link extraction, unsafe links, currency, variant identity, drop rules");
 }
}
