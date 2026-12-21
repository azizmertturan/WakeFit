package tr.wakefit.app;
import java.time.*;

public final class Plan {
 // Monday is bit 0. A zero mask schedules only the next occurrence.
 public static long next(String clock,int mask,long now,ZoneId zone) {
  LocalTime time=LocalTime.parse(clock);
  LocalDate date=Instant.ofEpochMilli(now).atZone(zone).toLocalDate();
  for(int i=0;i<=7;i++,date=date.plusDays(1)){
   int bit=1<<(date.getDayOfWeek().getValue()-1);
   if(mask!=0&&(mask&bit)==0)continue;
   long t=date.atTime(time).atZone(zone).toInstant().toEpochMilli();
   if(t>now)return t;
  }
  throw new IllegalArgumentException("Invalid schedule");
 }
}
