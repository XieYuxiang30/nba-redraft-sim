import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type {
  Game,
  Player,
  Pos,
  RealRecord,
  RealRecordsFile,
  Scenario,
  ScenariosFile,
  ScheduleFile,
  Team,
  TeamsFile,
} from '../src/shared/types';

type Division = 0 | 1 | 2;

interface TeamMeta {
  abbr: string;
  name: string;
  conference: 'East' | 'West';
  division: Division;
}

const TEAM_META: TeamMeta[] = [
  { abbr: 'ATL', name: 'Atlanta Hawks', conference: 'East', division: 0 },
  { abbr: 'BOS', name: 'Boston Celtics', conference: 'East', division: 0 },
  { abbr: 'CHA', name: 'Charlotte Bobcats', conference: 'East', division: 0 },
  { abbr: 'CHI', name: 'Chicago Bulls', conference: 'East', division: 0 },
  { abbr: 'CLE', name: 'Cleveland Cavaliers', conference: 'East', division: 0 },
  { abbr: 'DET', name: 'Detroit Pistons', conference: 'East', division: 1 },
  { abbr: 'IND', name: 'Indiana Pacers', conference: 'East', division: 1 },
  { abbr: 'MIA', name: 'Miami Heat', conference: 'East', division: 1 },
  { abbr: 'MIL', name: 'Milwaukee Bucks', conference: 'East', division: 1 },
  { abbr: 'NJN', name: 'New Jersey Nets', conference: 'East', division: 1 },
  { abbr: 'NYK', name: 'New York Knicks', conference: 'East', division: 2 },
  { abbr: 'ORL', name: 'Orlando Magic', conference: 'East', division: 2 },
  { abbr: 'PHI', name: 'Philadelphia 76ers', conference: 'East', division: 2 },
  { abbr: 'TOR', name: 'Toronto Raptors', conference: 'East', division: 2 },
  { abbr: 'WAS', name: 'Washington Wizards', conference: 'East', division: 2 },
  { abbr: 'DAL', name: 'Dallas Mavericks', conference: 'West', division: 0 },
  { abbr: 'DEN', name: 'Denver Nuggets', conference: 'West', division: 0 },
  { abbr: 'GSW', name: 'Golden State Warriors', conference: 'West', division: 0 },
  { abbr: 'HOU', name: 'Houston Rockets', conference: 'West', division: 0 },
  { abbr: 'LAC', name: 'Los Angeles Clippers', conference: 'West', division: 0 },
  { abbr: 'LAL', name: 'Los Angeles Lakers', conference: 'West', division: 1 },
  { abbr: 'MEM', name: 'Memphis Grizzlies', conference: 'West', division: 1 },
  { abbr: 'MIN', name: 'Minnesota Timberwolves', conference: 'West', division: 1 },
  { abbr: 'NOP', name: 'New Orleans Hornets', conference: 'West', division: 1 },
  { abbr: 'OKC', name: 'Oklahoma City Thunder', conference: 'West', division: 1 },
  { abbr: 'PHX', name: 'Phoenix Suns', conference: 'West', division: 2 },
  { abbr: 'POR', name: 'Portland Trail Blazers', conference: 'West', division: 2 },
  { abbr: 'SAC', name: 'Sacramento Kings', conference: 'West', division: 2 },
  { abbr: 'SAS', name: 'San Antonio Spurs', conference: 'West', division: 2 },
  { abbr: 'UTA', name: 'Utah Jazz', conference: 'West', division: 2 },
];

const BASE_PLAYERS: Record<string, string[]> = {
  ATL: ['Joe Johnson', 'Josh Smith', 'Marvin Williams', 'Zaza Pachulia', 'Speedy Claxton', 'Josh Childress', 'Maurice Evans', 'Tony Delk', 'Lloyd Pace', 'John Thomas'],
  BOS: ['Paul Pierce', 'Kevin Garnett', 'Ray Allen', 'Rajon Rondo', 'Kendrick Perkins', 'Glen Davis', 'Tony Allen', 'Rasheed Wallace', 'Eddie House', 'Marcus Thornton'],
  CHA: ['Gerald Wallace', 'Raymond Felton', 'Emeka Okafor', 'Raja Bell', 'Boris Diaw', 'Stephen Jackson', 'Tyson Chandler', 'Dwayne Bacon', 'Jeff Trepagnier', 'Matt Carroll'],
  CHI: ['Derrick Rose', 'Joakim Noah', 'Luol Deng', 'Carlos Boozer', 'Kirk Hinrich', 'Taj Gibson', 'Jimmy Butler', 'Nate Robinson', 'Aaron Gray', 'Jannero Pargo'],
  CLE: ['LeBron James', 'Zydrunas Ilgauskas', 'Anderson Varejao', 'Mo Williams', 'Delonte West', 'Ben Wallace', 'Wally Szczerbiak', 'Daniel Gibson', 'Donyell Marshall', 'Eric Snow'],
  DET: ['Chauncey Billups', 'Richard Hamilton', 'Ben Wallace', 'Rasheed Wallace', 'Tayshaun Prince', 'Jason Maxiell', 'Rodney Stuckey', 'Darko Milicic', 'Antonio McDyess', 'Arron Afflalo'],
  IND: ['Danny Granger', 'David West', 'Darren Collison', 'Paul George', 'Roy Hibbert', 'George Hill', 'Dahntay Jones', 'Jeff Foster', 'Troy Murphy', 'Mike Dunleavy'],
  MIA: ['Dwyane Wade', 'Shaquille O’Neal', 'Alonzo Mourning', 'Udonis Haslem', 'Michael Beasley', 'Mario Chalmers', 'Dorell Wright', 'Chris Quinn', 'Jamaal Magloire', 'Shawn Marion'],
  MIL: ['Michael Redd', 'Andrew Bogut', 'Brandon Jennings', 'Carlos Delfino', 'Ersan Ilyasova', 'Luke Ridnour', 'Corey Maggette', 'John Salmons', 'Kurt Thomas', 'Dan Gadzuric'],
  NJN: ['Jason Kidd', 'Vince Carter', 'Devin Harris', 'Brook Lopez', 'Richard Jefferson', 'Kenyon Martin', 'Kerry Kittles', 'Keith Van Horn', 'Lucious Harris', 'Brian Newmark'],
  NYK: ['Carmelo Anthony', 'David Lee', 'Chris Duhon', 'Wilson Chandler', 'Danilo Gallinari', 'Jared Jeffries', 'Eddy Curry', 'Nate Robinson', 'Quentin Richardson', 'Toney Douglas'],
  ORL: ['Dwight Howard', 'Hedo Turkoglu', 'Rashard Lewis', 'Jameer Nelson', 'Mickael Pietrus', 'Marcin Gortat', 'JJ Redick', 'Courtney Lee', 'Jason Richardson', 'Brandon Bass'],
  PHI: ['Allen Iverson', 'Andre Iguodala', 'Elton Brand', 'Jrue Holiday', 'Andre Miller', 'Thaddeus Young', 'Samuel Dalembert', 'Jason Kapono', 'Lou Williams', 'Kyle Korver'],
  TOR: ['Chris Bosh', 'Andrea Bargnani', 'Jose Calderon', 'DeMar DeRozan', 'Ed Davis', 'Amir Johnson', 'Jerryd Bayless', 'Linas Kleiza', 'Sonny Weems', 'Anthony Parker'],
  WAS: ['Gilbert Arenas', 'Caron Butler', 'Antawn Jamison', 'John Wall', 'Brendan Haywood', 'Andray Blatche', 'Nick Young', 'Mike Miller', 'Josh Howard', 'Drew Gooden'],
  DAL: ['Dirk Nowitzki', 'Jason Kidd', 'Jason Terry', 'Erick Dampier', 'Josh Howard', 'Shawn Marion', 'Brendan Haywood', 'Caron Butler', 'Brian Cardinal', 'Jae Crowder'],
  DEN: ['Carmelo Anthony', 'Chauncey Billups', 'Kenyon Martin', 'Nene', 'J.R. Smith', 'Ty Lawson', 'Andre Miller', 'Chris Andersen', 'Anthony Carter', 'Kosta Koufos'],
  GSW: ['Stephen Curry', 'Monta Ellis', 'David Lee', 'Andris Biedrins', 'Corey Maggette', 'Klay Thompson', 'Dorell Wright', 'Jason Richardson', 'Chris Hunter', 'C.J. Watson'],
  HOU: ['Yao Ming', 'Tracy McGrady', 'Ron Artest', 'Luis Scola', 'Aaron Brooks', 'Shane Battier', 'Kyle Lowry', 'Carl Landry', 'Brad Miller', 'Chuck Hayes'],
  LAC: ['Baron Davis', 'Chris Kaman', 'Blake Griffin', 'Eric Gordon', 'Mo Williams', 'Randy Foye', 'DeAndre Jordan', 'Craig Smith', 'Sebastian Telfair', 'Ryan Gomes'],
  LAL: ['Kobe Bryant', 'Shaquille O’Neal', 'Pau Gasol', 'Andrew Bynum', 'Lamar Odom', 'Derek Fisher', 'Ron Artest', 'Trevor Ariza', 'Jordan Farmar', 'Josh Powell'],
  MEM: ['Zach Randolph', 'Marc Gasol', 'Mike Conley', 'Rudy Gay', 'O.J. Mayo', 'Hasheem Thabeet', 'Darrell Arthur', 'Jamaal Tinsley', 'Steven Hunter', 'DeJuan Wagner'],
  MIN: ['Kevin Love', 'Anthony Randolph', 'Jonny Flynn', 'Corey Brewer', 'Ryan Hollins', 'Al Jefferson', 'Sebastian Telfair', 'Oleksiy Pecherov', 'Jason Hart', 'Mark Madsen'],
  NOP: ['Chris Paul', 'Tyson Chandler', 'David West', 'Marco Belinelli', 'Emeka Okafor', 'Trevor Ariza', 'Carl Landry', 'Willie Green', 'Darius Songaila', 'Peja Stojakovic'],
  OKC: ['Kevin Durant', 'Russell Westbrook', 'James Harden', 'Serge Ibaka', 'Jeff Green', 'Thabo Sefolosha', 'Nick Collison', 'Nenad Krstic', 'Eric Maynor', 'Kevin Ollie'],
  PHX: ['Steve Nash', 'Amar’e Stoudemire', 'Shawn Marion', 'Grant Hill', 'Jason Richardson', 'Channing Frye', 'Robin Lopez', 'Goran Dragic', 'Jared Dudley', 'Hedo Turkoglu'],
  POR: ['Brandon Roy', 'LaMarcus Aldridge', 'Andre Miller', 'Joel Przybilla', 'Rudy Fernandez', 'Nicolas Batum', 'Marcus Camby', 'Wesley Matthews', 'Jerryd Bayless', 'Greg Oden'],
  SAC: ['Tyreke Evans', 'Kevin Martin', 'Jason Thompson', 'Ben Udrih', 'Francisco Garcia', 'Andres Nocioni', 'Spencer Hawes', 'Sean Singletary', 'Donte Greene', 'Brad Miller'],
  SAS: ['Tim Duncan', 'Manu Ginobili', 'Tony Parker', 'David Robinson', 'Richard Jefferson', 'Matt Bonner', 'DeJuan Blair', 'George Hill', 'Brent Barry', 'Fabricio Oberto'],
  UTA: ['Deron Williams', 'Carlos Boozer', 'Mehmet Okur', 'Andrei Kirilenko', 'Paul Millsap', 'Gordon Hayward', 'Derrick Favors', 'Raja Bell', 'Earl Watson', 'Kyryl Natyazhko'],
};

interface PlayerSeed {
  off: number;
  def: number;
  dur: number;
  age: number;
  pos: Pos;
}

const PLAYER_SEEDS: Record<string, PlayerSeed> = {
  'Darko Milicic': { off: 50, def: 58, dur: 72, age: 18, pos: 'C' },
  'Carmelo Anthony': { off: 86, def: 62, dur: 84, age: 20, pos: 'SF' },
  'Dwyane Wade': { off: 88, def: 72, dur: 80, age: 22, pos: 'SG' },
  'Chris Bosh': { off: 81, def: 70, dur: 86, age: 20, pos: 'PF' },
  'Greg Oden': { off: 70, def: 84, dur: 52, age: 20, pos: 'C' },
  'Kevin Durant': { off: 89, def: 64, dur: 88, age: 19, pos: 'SF' },
  'Hasheem Thabeet': { off: 50, def: 76, dur: 74, age: 22, pos: 'C' },
  'Stephen Curry': { off: 86, def: 64, dur: 84, age: 21, pos: 'PG' },
  'James Harden': { off: 84, def: 64, dur: 86, age: 20, pos: 'SG' },
  'Ricky Rubio': { off: 69, def: 71, dur: 78, age: 18, pos: 'PG' },
  'Marvin Williams': { off: 72, def: 64, dur: 82, age: 19, pos: 'SF' },
  'Chris Paul': { off: 89, def: 76, dur: 86, age: 20, pos: 'PG' },
  'Deron Williams': { off: 82, def: 68, dur: 86, age: 21, pos: 'PG' },
  'Andrea Bargnani': { off: 74, def: 53, dur: 78, age: 21, pos: 'PF' },
  'LaMarcus Aldridge': { off: 80, def: 70, dur: 86, age: 21, pos: 'PF' },
  'Brandon Roy': { off: 84, def: 67, dur: 78, age: 22, pos: 'SG' },
  'LeBron James': { off: 93, def: 74, dur: 90, age: 24, pos: 'SF' },
  'Kobe Bryant': { off: 92, def: 72, dur: 82, age: 30, pos: 'SG' },
  'Tim Duncan': { off: 86, def: 90, dur: 84, age: 32, pos: 'PF' },
  'Kevin Garnett': { off: 82, def: 88, dur: 84, age: 32, pos: 'PF' },
  'Dirk Nowitzki': { off: 90, def: 62, dur: 84, age: 31, pos: 'PF' },
  'Steve Nash': { off: 88, def: 55, dur: 78, age: 35, pos: 'PG' },
  'Jason Kidd': { off: 76, def: 80, dur: 82, age: 35, pos: 'PG' },
  'Shaquille O’Neal': { off: 86, def: 72, dur: 62, age: 36, pos: 'C' },
  'Dwight Howard': { off: 82, def: 88, dur: 90, age: 24, pos: 'C' },
  'Chauncey Billups': { off: 82, def: 76, dur: 80, age: 32, pos: 'PG' },
  'Richard Hamilton': { off: 78, def: 62, dur: 78, age: 30, pos: 'SG' },
  'Ben Wallace': { off: 54, def: 90, dur: 84, age: 34, pos: 'C' },
  'Rasheed Wallace': { off: 74, def: 82, dur: 80, age: 33, pos: 'PF' },
  'Tayshaun Prince': { off: 72, def: 79, dur: 84, age: 28, pos: 'SF' },
  'Zach Randolph': { off: 84, def: 70, dur: 82, age: 28, pos: 'PF' },
  'Marc Gasol': { off: 76, def: 80, dur: 84, age: 25, pos: 'C' },
  'Mike Conley': { off: 76, def: 70, dur: 84, age: 22, pos: 'PG' },
  'Rudy Gay': { off: 80, def: 66, dur: 82, age: 23, pos: 'SF' },
  'O.J. Mayo': { off: 76, def: 60, dur: 80, age: 22, pos: 'SG' },
  'Kevin Love': { off: 84, def: 68, dur: 80, age: 21, pos: 'PF' },
  'Al Jefferson': { off: 80, def: 68, dur: 76, age: 24, pos: 'C' },
  'Russell Westbrook': { off: 84, def: 70, dur: 86, age: 21, pos: 'PG' },
  'Serge Ibaka': { off: 68, def: 86, dur: 86, age: 20, pos: 'PF' },
  'Jeff Green': { off: 74, def: 66, dur: 82, age: 23, pos: 'SF' },
  'Manu Ginobili': { off: 85, def: 72, dur: 76, age: 31, pos: 'SG' },
  'Tony Parker': { off: 83, def: 62, dur: 82, age: 27, pos: 'PG' },
  'Joe Johnson': { off: 82, def: 62, dur: 84, age: 28, pos: 'SG' },
  'Josh Smith': { off: 78, def: 82, dur: 86, age: 24, pos: 'SF' },
  'Paul Pierce': { off: 85, def: 70, dur: 82, age: 31, pos: 'SF' },
  'Ray Allen': { off: 84, def: 62, dur: 84, age: 33, pos: 'SG' },
  'Rajon Rondo': { off: 76, def: 76, dur: 84, age: 23, pos: 'PG' },
  'Danny Granger': { off: 82, def: 68, dur: 80, age: 26, pos: 'SF' },
  'David West': { off: 80, def: 72, dur: 80, age: 29, pos: 'PF' },
  'Carlos Boozer': { off: 82, def: 66, dur: 76, age: 28, pos: 'PF' },
  'Andrei Kirilenko': { off: 72, def: 86, dur: 78, age: 28, pos: 'SF' },
  'Yao Ming': { off: 82, def: 78, dur: 60, age: 28, pos: 'C' },
  'Tracy McGrady': { off: 86, def: 62, dur: 62, age: 29, pos: 'SG' },
  'Ron Artest': { off: 76, def: 86, dur: 80, age: 29, pos: 'SF' },
  'Luis Scola': { off: 78, def: 68, dur: 84, age: 29, pos: 'PF' },
  'Andre Iguodala': { off: 76, def: 80, dur: 86, age: 25, pos: 'SF' },
  'Allen Iverson': { off: 88, def: 58, dur: 72, age: 34, pos: 'PG' },
  'Gilbert Arenas': { off: 84, def: 58, dur: 66, age: 27, pos: 'PG' },
  'Antawn Jamison': { off: 80, def: 62, dur: 80, age: 33, pos: 'PF' },
  'Caron Butler': { off: 78, def: 68, dur: 76, age: 29, pos: 'SF' },
  'Gerald Wallace': { off: 78, def: 80, dur: 82, age: 27, pos: 'SF' },
  'Rudy Fernandez': { off: 72, def: 62, dur: 80, age: 24, pos: 'SG' },
  'Nicolas Batum': { off: 70, def: 74, dur: 82, age: 21, pos: 'SF' },
  'Andre Miller': { off: 76, def: 66, dur: 84, age: 33, pos: 'PG' },
  'Joel Przybilla': { off: 54, def: 78, dur: 72, age: 29, pos: 'C' },
  'Marcus Camby': { off: 58, def: 86, dur: 70, age: 35, pos: 'C' },
  'Derrick Rose': { off: 85, def: 62, dur: 82, age: 21, pos: 'PG' },
  'Joakim Noah': { off: 68, def: 82, dur: 78, age: 24, pos: 'C' },
  'Luol Deng': { off: 76, def: 76, dur: 84, age: 24, pos: 'SF' },
  'Amar’e Stoudemire': { off: 86, def: 58, dur: 76, age: 27, pos: 'PF' },
  'Grant Hill': { off: 76, def: 70, dur: 68, age: 37, pos: 'SF' },
  'Channing Frye': { off: 74, def: 62, dur: 82, age: 26, pos: 'PF' },
  'Goran Dragic': { off: 74, def: 62, dur: 84, age: 23, pos: 'PG' },
  'Blake Griffin': { off: 84, def: 66, dur: 84, age: 20, pos: 'PF' },
  'Eric Gordon': { off: 78, def: 60, dur: 76, age: 21, pos: 'SG' },
  'Chris Kaman': { off: 72, def: 72, dur: 68, age: 27, pos: 'C' },
  'DeAndre Jordan': { off: 62, def: 80, dur: 88, age: 21, pos: 'C' },
  'Andrew Bogut': { off: 72, def: 78, dur: 68, age: 25, pos: 'C' },
  'Michael Redd': { off: 80, def: 58, dur: 66, age: 30, pos: 'SG' },
  'Tyson Chandler': { off: 60, def: 84, dur: 76, age: 27, pos: 'C' },
  'Peja Stojakovic': { off: 82, def: 56, dur: 66, age: 31, pos: 'SF' },
  'David Lee': { off: 78, def: 66, dur: 82, age: 26, pos: 'PF' },
  'Klay Thompson': { off: 74, def: 64, dur: 82, age: 19, pos: 'SG' },
  'Monta Ellis': { off: 82, def: 58, dur: 80, age: 24, pos: 'SG' },
  'Tyreke Evans': { off: 78, def: 64, dur: 78, age: 20, pos: 'SG' },
  'Kevin Martin': { off: 80, def: 58, dur: 76, age: 26, pos: 'SG' },
  'DeJuan Blair': { off: 74, def: 66, dur: 78, age: 20, pos: 'PF' },
  'Matt Bonner': { off: 68, def: 58, dur: 82, age: 29, pos: 'PF' },
  'Paul Millsap': { off: 78, def: 74, dur: 84, age: 24, pos: 'PF' },
  'Mehmet Okur': { off: 76, def: 64, dur: 74, age: 30, pos: 'C' },
  'Michael Beasley': { off: 78, def: 56, dur: 74, age: 21, pos: 'PF' },
  'Mario Chalmers': { off: 72, def: 68, dur: 80, age: 23, pos: 'PG' },
  'Udonis Haslem': { off: 66, def: 72, dur: 80, age: 29, pos: 'PF' },
};

const FEATURED_ROSTERS: Record<string, string[]> = {
  '2003-04:DET': ['Darko Milicic', 'Chauncey Billups', 'Richard Hamilton', 'Ben Wallace', 'Rasheed Wallace', 'Tayshaun Prince', 'Jason Maxiell', 'Rodney Stuckey', 'Antonio McDyess', 'Arron Afflalo'],
  '2007-08:POR': ['Greg Oden', 'Brandon Roy', 'LaMarcus Aldridge', 'Andre Miller', 'Joel Przybilla', 'Rudy Fernandez', 'Nicolas Batum', 'Marcus Camby', 'Wesley Matthews', 'Jerryd Bayless'],
  '2009-10:MEM': ['Hasheem Thabeet', 'Zach Randolph', 'Marc Gasol', 'Mike Conley', 'Rudy Gay', 'O.J. Mayo', 'Darrell Arthur', 'Jamaal Tinsley', 'Steven Hunter', 'DeJuan Wagner'],
  '2009-10:MIN': ['Ricky Rubio', 'Kevin Love', 'Anthony Randolph', 'Jonny Flynn', 'Corey Brewer', 'Ryan Hollins', 'Al Jefferson', 'Sebastian Telfair', 'Oleksiy Pecherov', 'Jason Hart'],
  '2005-06:ATL': ['Marvin Williams', 'Joe Johnson', 'Josh Smith', 'Zaza Pachulia', 'Speedy Claxton', 'Josh Childress', 'Maurice Evans', 'Tony Delk', 'Lloyd Pace', 'John Thomas'],
  '2006-07:TOR': ['Andrea Bargnani', 'Chris Bosh', 'Jose Calderon', 'Anthony Parker', 'TJ Ford', 'Jason Kapono', 'Chris Humphries', 'Pape Sow', 'Dwayne Jones', 'Milt Palacio'],
};

const SEASONS = ['2003-04', '2005-06', '2006-07', '2007-08', '2009-10'];

const REAL_WINS: Record<string, number[]> = {
  '2003-04': [28, 36, 18, 23, 21, 54, 61, 42, 41, 41, 39, 21, 33, 33, 25, 52, 32, 37, 45, 28, 56, 50, 58, 41, 37, 44, 21, 44, 58, 42],
  '2005-06': [26, 33, 26, 41, 42, 64, 36, 52, 30, 49, 23, 36, 38, 27, 42, 60, 44, 34, 34, 47, 45, 49, 63, 38, 33, 54, 21, 44, 58, 41],
  '2006-07': [30, 24, 33, 49, 50, 53, 41, 44, 28, 41, 33, 40, 35, 47, 41, 67, 45, 42, 52, 28, 42, 22, 58, 39, 31, 61, 32, 33, 58, 51],
  '2007-08': [37, 66, 35, 33, 45, 59, 41, 15, 26, 34, 33, 52, 40, 41, 41, 51, 50, 48, 55, 23, 57, 22, 56, 56, 20, 55, 41, 38, 56, 54],
  '2009-10': [53, 50, 44, 41, 27, 27, 32, 47, 29, 12, 42, 59, 41, 40, 26, 55, 43, 26, 42, 29, 57, 40, 50, 34, 50, 54, 50, 31, 53, 53],
};

const REAL_PLAYOFF_ROUNDS: Record<string, Record<string, number>> = {
  '2003-04': { BOS: 1, DET: 3, IND: 3, MIA: 1, MIL: 1, NJN: 2, NYK: 1, CLE: 1, SAS: 5, MIN: 2, LAL: 1, DAL: 2, PHO: 1, MEM: 1, HOU: 1, UTA: 1 },
  '2005-06': { DET: 3, MIA: 5, NJN: 2, CLE: 1, WAS: 1, CHI: 1, IND: 1, PHI: 1, SAS: 4, DAL: 2, PHX: 3, MEM: 1, LAC: 2, DEN: 1, SAC: 1, UTA: 1 },
  '2006-07': { DET: 2, CLE: 3, CHI: 2, TOR: 1, MIA: 1, WAS: 1, NJN: 1, ORL: 1, DAL: 2, PHX: 2, SAS: 5, UTA: 3, HOU: 1, DEN: 1, LAL: 1, GSW: 3 },
  '2007-08': { BOS: 5, DET: 3, ORL: 2, CLE: 2, WAS: 1, TOR: 1, ATL: 1, LAL: 4, SAS: 2, NOH: 1, PHX: 1, UTA: 2, HOU: 1, GSW: 1, DAL: 1 },
  '2009-10': { BOS: 4, ORL: 3, CLE: 2, ATL: 1, CHI: 1, MIA: 1, NYK: 1, PHI: 1, LAL: 5, PHX: 3, SAS: 2, DAL: 1, UTA: 1, OKC: 2, POR: 1, MEM: 2 },
};

const PROTECTED_TEAMS = new Set(['DET', 'POR', 'MEM', 'MIN', 'ATL', 'TOR']);

const SCENARIOS: Scenario[] = [
  {
    id: '2003-DET-2', year: 2003, season: '2003-04', team: 'DET', teamFullName: 'Detroit Pistons', pick: 2,
    question: '米利西奇还是安东尼？', realPickPlayerName: 'Darko Milicic',
    alternatives: ['Carmelo Anthony', 'Dwyane Wade', 'Chris Bosh'],
    contextNote: '活塞用榜眼签选了米利西奇，安东尼和韦德成为未来名人堂。',
    options: [
      { name: 'Carmelo Anthony', off: 80, def: 62, dur: 84, age: 19, pos: 'SF', isRookie: true },
      { name: 'Dwyane Wade', off: 83, def: 68, dur: 82, age: 21, pos: 'SG', isRookie: true },
      { name: 'Chris Bosh', off: 76, def: 66, dur: 86, age: 19, pos: 'PF', isRookie: true },
    ],
  },
  {
    id: '2007-POR-1', year: 2007, season: '2007-08', team: 'POR', teamFullName: 'Portland Trail Blazers', pick: 1,
    question: '奥登还是杜兰特？', realPickPlayerName: 'Greg Oden',
    alternatives: ['Kevin Durant'],
    contextNote: '开拓者选了奥登，杜兰特成为历史级得分手。',
    options: [
      { name: 'Kevin Durant', off: 85, def: 60, dur: 88, age: 19, pos: 'SF', isRookie: true },
    ],
  },
  {
    id: '2009-MEM-2', year: 2009, season: '2009-10', team: 'MEM', teamFullName: 'Memphis Grizzlies', pick: 2,
    question: '塔比特还是库里？', realPickPlayerName: 'Hasheem Thabeet',
    alternatives: ['Stephen Curry', 'James Harden'],
    contextNote: '灰熊用榜眼签选了塔比特，库里第7顺位被勇士拿走。',
    options: [
      { name: 'Stephen Curry', off: 82, def: 62, dur: 84, age: 21, pos: 'PG', isRookie: true },
      { name: 'James Harden', off: 81, def: 60, dur: 85, age: 20, pos: 'SG', isRookie: true },
    ],
  },
  {
    id: '2009-MIN-5', year: 2009, season: '2009-10', team: 'MIN', teamFullName: 'Minnesota Timberwolves', pick: 5,
    question: '卢比奥还是库里？', realPickPlayerName: 'Ricky Rubio',
    alternatives: ['Stephen Curry'],
    contextNote: '森林狼手握5、6号签都跳过库里。',
    options: [
      { name: 'Stephen Curry', off: 82, def: 62, dur: 84, age: 21, pos: 'PG', isRookie: true },
    ],
  },
  {
    id: '2005-ATL-2', year: 2005, season: '2005-06', team: 'ATL', teamFullName: 'Atlanta Hawks', pick: 2,
    question: '马文·威廉姆斯还是保罗？', realPickPlayerName: 'Marvin Williams',
    alternatives: ['Chris Paul', 'Deron Williams'],
    contextNote: '老鹰用榜眼签选了马文，保罗成为历史级控卫。',
    options: [
      { name: 'Chris Paul', off: 84, def: 72, dur: 85, age: 20, pos: 'PG', isRookie: true },
      { name: 'Deron Williams', off: 79, def: 66, dur: 86, age: 21, pos: 'PG', isRookie: true },
    ],
  },
  {
    id: '2006-TOR-1', year: 2006, season: '2006-07', team: 'TOR', teamFullName: 'Toronto Raptors', pick: 1,
    question: '巴尼亚尼还是阿尔德里奇？', realPickPlayerName: 'Andrea Bargnani',
    alternatives: ['LaMarcus Aldridge', 'Brandon Roy'],
    contextNote: '猛龙选了巴尼亚尼，阿尔德里奇成为全明星大前。',
    options: [
      { name: 'LaMarcus Aldridge', off: 77, def: 68, dur: 86, age: 21, pos: 'PF', isRookie: true },
      { name: 'Brandon Roy', off: 82, def: 65, dur: 80, age: 22, pos: 'SG', isRookie: true },
    ],
  },
];

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function hash(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i += 1) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function fallbackPlayer(name: string, seasonYear: number, index: number): Player {
  const h = hash(`${seasonYear}:${name}:${index}`);
  const positions: Pos[] = ['PG', 'SG', 'SF', 'PF', 'C'];
  return {
    name,
    off: 55 + (h % 28),
    def: 51 + ((h >>> 5) % 27),
    dur: 72 + ((h >>> 11) % 20),
    age: clamp(23 + ((h >>> 17) % 12) + (seasonYear - 2009), 19, 38),
    pos: positions[(h >>> 23) % positions.length] ?? 'SF',
  };
}

function makePlayer(name: string, season: string, index: number): Player {
  const seasonYear = Number(season.slice(0, 4));
  const override = PLAYER_SEEDS[name];
  const base = override ?? fallbackPlayer(name, seasonYear, index);
  const drift = seasonYear - 2009;
  return {
    name,
    off: clamp(Math.round(base.off + drift * 0.25), 45, 95),
    def: clamp(Math.round(base.def + drift * 0.18), 45, 95),
    dur: clamp(base.dur, 45, 95),
    age: clamp(base.age + drift, 19, 38),
    pos: base.pos,
    isRookie: false,
  };
}

function buildTeams(season: string): TeamsFile {
  const teams: Record<string, Team> = {};
  for (const meta of TEAM_META) {
    const featured = FEATURED_ROSTERS[`${season}:${meta.abbr}`];
    let names = featured ? [...featured] : [...(BASE_PLAYERS[meta.abbr] ?? [])];
    names = names.filter((name, i) => names.indexOf(name) === i);
    if (names.length < 10) {
      const extras = BASE_PLAYERS[meta.abbr] ?? [];
      for (const name of extras) {
        if (names.length >= 10) break;
        if (!names.includes(name)) names.push(name);
      }
    }
    while (names.length < 10) names.push(`Bench Player ${meta.abbr} ${names.length + 1}`);
    teams[meta.abbr] = {
      name: meta.name,
      conference: meta.conference,
      players: names.slice(0, 10).map((name, i) => makePlayer(name, season, i)),
    };
  }
  return { season, teams };
}

function buildSchedule(season: string): ScheduleFile {
  const games: Game[] = [];
  let gameId = 1;
  const addPair = (home: string, away: string, count: number): void => {
    const first = Math.floor(count / 2);
    for (let i = 0; i < first; i += 1) {
      games.push({ gameId: gameId++, home, away });
      games.push({ gameId: gameId++, home: away, away: home });
    }
    if (count % 2 === 1) games.push({ gameId: gameId++, home, away });
  };

  const east = TEAM_META.filter((t) => t.conference === 'East');
  const west = TEAM_META.filter((t) => t.conference === 'West');

  for (const conference of [east, west]) {
    for (let i = 0; i < conference.length; i += 1) {
      for (let j = i + 1; j < conference.length; j += 1) {
        const a = conference[i];
        const b = conference[j];
        if (a.division === b.division) {
          addPair(a.abbr, b.abbr, 4);
          continue;
        }
        const low = a.division < b.division ? a : b;
        const high = a.division < b.division ? b : a;
        const lowIndex = conference.filter((t) => t.division === low.division).findIndex((t) => t.abbr === low.abbr);
        const highIndex = conference.filter((t) => t.division === high.division).findIndex((t) => t.abbr === high.abbr);
        const k = ((highIndex - lowIndex) % 5 + 5) % 5;
        if (k <= 2) {
          addPair(low.abbr, high.abbr, 4);
          continue;
        }
        const extraHome = k === 3 ? low.abbr : high.abbr;
        addPair(extraHome, extraHome === low.abbr ? high.abbr : low.abbr, 3);
      }
    }
  }

  for (const a of east) {
    for (const b of west) addPair(a.abbr, b.abbr, 2);
  }

  return { season, games };
}

function buildRealRecords(season: string): Record<string, RealRecord> {
  const rounds = REAL_PLAYOFF_ROUNDS[season] ?? {};
  const wins = [...(REAL_WINS[season] ?? [])];
  const target = TEAM_META.length * 82;
  const current = wins.reduce((sum, value) => sum + value, 0);
  let delta = target - current;
  const candidates = TEAM_META
    .map((meta, index) => ({ abbr: meta.abbr, index }))
    .filter(({ abbr }) => !PROTECTED_TEAMS.has(abbr) && (rounds[abbr] ?? 0) === 0)
    .reverse();

  while (delta !== 0 && candidates.length > 0) {
    let changed = false;
    for (const { index } of candidates) {
      if (delta === 0) break;
      const step = delta > 0 ? 1 : -1;
      if (wins[index] + step < 0 || wins[index] + step > 82) continue;
      wins[index] += step;
      delta -= step;
      changed = true;
    }
    if (!changed) break;
  }

  const records: Record<string, RealRecord> = {};
  TEAM_META.forEach((meta, index) => {
    records[meta.abbr] = {
      wins: wins[index] ?? 41,
      losses: 82 - (wins[index] ?? 41),
      playoffRound: rounds[meta.abbr] ?? 0,
    };
  });
  return records;
}

function validateSchedule(schedule: ScheduleFile): void {
  if (schedule.games.length !== 1230) throw new Error(`${schedule.season}: expected 1230 games, got ${schedule.games.length}`);
  const counts = new Map<string, { total: number; home: number; away: number }>();
  for (const game of schedule.games) {
    const home = counts.get(game.home) ?? { total: 0, home: 0, away: 0 };
    const away = counts.get(game.away) ?? { total: 0, home: 0, away: 0 };
    home.total += 1;
    home.home += 1;
    away.total += 1;
    away.away += 1;
    counts.set(game.home, home);
    counts.set(game.away, away);
  }
  for (const meta of TEAM_META) {
    const row = counts.get(meta.abbr);
    if (!row || row.total !== 82 || row.home !== 41 || row.away !== 41) {
      throw new Error(`${schedule.season}: invalid schedule for ${meta.abbr}`);
    }
  }
}

function validateTeams(teamsFile: TeamsFile): void {
  const teams = Object.values(teamsFile.teams);
  if (teams.length !== 30) throw new Error(`${teamsFile.season}: expected 30 teams, got ${teams.length}`);
  for (const team of teams) {
    if (team.players.length < 10) throw new Error(`${teamsFile.season}: ${team.name} has fewer than 10 players`);
    if (team.conference !== 'East' && team.conference !== 'West') throw new Error(`${teamsFile.season}: bad conference`);
    for (const player of team.players) {
      if (!['PG', 'SG', 'SF', 'PF', 'C'].includes(player.pos)) throw new Error(`bad position: ${player.pos}`);
      if (player.off < 0 || player.off > 99 || player.def < 0 || player.def > 99 || player.dur < 0 || player.dur > 99) {
        throw new Error(`bad rating for ${player.name}`);
      }
    }
  }
}

async function writeJson(relativePath: string, data: unknown): Promise<void> {
  const fullPath = path.join(process.cwd(), 'public', 'data', relativePath);
  await mkdir(path.dirname(fullPath), { recursive: true });
  await writeFile(fullPath, JSON.stringify(data), 'utf8');
}

async function main(): Promise<void> {
  const realRecords: RealRecordsFile = {};
  for (const season of SEASONS) {
    const teams = buildTeams(season);
    const schedule = buildSchedule(season);
    validateTeams(teams);
    validateSchedule(schedule);
    await writeJson(`teams/${season}.json`, teams);
    await writeJson(`schedules/${season}.json`, schedule);
    realRecords[season] = buildRealRecords(season);
  }
  await writeJson('scenarios.json', { scenarios: SCENARIOS } satisfies ScenariosFile);
  await writeJson('real-records.json', realRecords);
  console.log(`OK: seeded ${SEASONS.length} seasons, ${TEAM_META.length} teams, 1230 games per season.`);
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
